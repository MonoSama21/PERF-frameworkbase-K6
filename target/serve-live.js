const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, exec } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const targetDir = __dirname;
const reportDir = path.join(targetDir, 'report');
const runnerPath = path.join(rootDir, 'squads', 'Team_A', 'features', 'JIRA-001-FlujoCRUD', 'runner.js');
const scenario = getArgument('scenario', 'secuencial');
const environment = getArgument('env', 'DEV');
const requestedPort = Number(getArgument('port', '7070'));
const autoOpen = !process.argv.includes('--no-open');
const clients = new Set();
const requests = [];
const rawLines = [];
let currentRequest = null;
let k6Process = null;
let activePort = requestedPort;
let summaryReport = null;
let summaryTimer = null;

function getArgument(name, fallback) {
  const prefix = `--${name}=`;
  const argument = process.argv.find((value) => value.startsWith(prefix));
  return argument ? argument.slice(prefix.length) : fallback;
}

function send(payload) {
  const message = `data: ${JSON.stringify(payload)}\n\n`;
  for (const client of clients) {
    client.write(message);
  }
}

function writeRaw(line) {
  rawLines.push(line);
  fs.appendFileSync(path.join(targetDir, 'live-execution.log'), `${line}\n`);
}

function parseJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function completeCurrentRequest() {
  if (!currentRequest) return;

  currentRequest.finishedAt = new Date().toISOString();
  requests.push(currentRequest);
  send({ type: 'request', data: currentRequest });
  currentRequest = null;
}

function parseK6Line(rawLine, source) {
  const line = rawLine.trim();
  if (!line) return;

  writeRaw(`[${source}] ${line}`);
  process.stdout.write(`${line}\n`);

  const messageMatch = line.match(/\bmsg="(.*)"(?:\s+source=console)?$/);
  let content = line;
  if (messageMatch) {
    try {
      content = JSON.parse(`"${messageMatch[1]}"`);
    } catch {
      content = messageMatch[1];
    }
  } else {
    const contentMatch = line.match(/^(?:INFO|WARN|ERRO)\[[^\]]+\]\s*(.*?)(?:\s+source=console)?$/);
    content = contentMatch ? contentMatch[1].trim() : line;
  }

  const requestMatch = content.match(/^🚀\s+(.*)$/);
  if (requestMatch) {
    completeCurrentRequest();
    currentRequest = {
      name: requestMatch[1],
      method: '',
      url: '',
      headers: {},
      body: null,
      status: null,
      responseBody: null,
      source,
      startedAt: new Date().toISOString(),
    };
    return;
  }

  if (!currentRequest) return;

  const urlMatch = content.match(/^🌐 URL:\s*(.*)$/);
  if (urlMatch) {
    currentRequest.url = urlMatch[1].trim();
    return;
  }

  const methodMatch = content.match(/^📌 METHOD:\s*(.*)$/);
  if (methodMatch) {
    currentRequest.method = methodMatch[1].trim();
    return;
  }

  const headersMatch = content.match(/^📦 HEADERS:\s*(.*)$/);
  if (headersMatch) {
    currentRequest.headers = parseJson(headersMatch[1]);
    return;
  }

  const bodyMatch = content.match(/^📝 BODY:\s*(.*)$/);
  if (bodyMatch) {
    currentRequest.body = parseJson(bodyMatch[1]);
    return;
  }

  const statusMatch = content.match(/^📊 STATUS:\s*(\d+)$/);
  if (statusMatch) {
    currentRequest.status = Number(statusMatch[1]);
    return;
  }

  const responseMatch = content.match(/^📥 RESPONSE BODY:\s*(.*)$/);
  if (responseMatch) {
    currentRequest.responseBody = parseJson(responseMatch[1]);
    completeCurrentRequest();
  }
}

function streamOutput(stream, source) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';
    for (const line of lines) parseK6Line(line, source);
  });
  stream.on('end', () => {
    if (buffer) parseK6Line(buffer, source);
  });
}

function startK6() {
  fs.mkdirSync(reportDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'live-execution.log'), '');
  writeSummaryHtml({ rows: [] });
  const summaryPath = path.join(targetDir, 'summary.json');
  const jsonPath = path.join(targetDir, 'k6-results.json');

  k6Process = spawn('k6', [
    'run',
    '--env', `ENV=${environment}`,
    '--env', `SCENARIO=${scenario}`,
    '--summary-export', summaryPath,
    '--out', `json=${jsonPath}`,
    runnerPath,
  ], {
    cwd: rootDir,
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  send({ type: 'status', data: `Ejecutando k6: ${runnerPath}` });
  streamOutput(k6Process.stdout, 'stdout');
  streamOutput(k6Process.stderr, 'stderr');

  k6Process.on('close', (code) => {
    if (summaryTimer) clearInterval(summaryTimer);
    completeCurrentRequest();
    summaryReport = buildSummaryReport(jsonPath);
    send({ type: 'summary', data: summaryReport });
    send({ type: 'done', code });
  });

  k6Process.on('error', (error) => {
    send({ type: 'error', data: error.message });
  });

  summaryTimer = setInterval(() => {
    const liveReport = buildSummaryReport(jsonPath, false);
    if (liveReport.rows.some((row) => row.label !== 'TOTAL')) {
      summaryReport = liveReport;
      send({ type: 'summary', data: summaryReport });
    }
  }, 500);
}

function buildSummaryReport(jsonPath, persist = true) {
  const groups = new Map();
  const lines = fs.existsSync(jsonPath) ? fs.readFileSync(jsonPath, 'utf8').split(/\r?\n/) : [];

  for (const line of lines) {
    if (!line.trim()) continue;
    let point;
    try {
      point = JSON.parse(line);
    } catch {
      continue;
    }

    if (point.metric !== 'http_req_duration' || point.type !== 'Point' || !point.data) continue;
    const tags = point.data.tags || {};
    const rawUrl = tags.url || tags.name || 'unknown';
    const normalizedUrl = rawUrl.replace(/\/usuarios\/[^/?#]+(?=$|[?#])/, '/usuarios/:id');
    const label = `${tags.method || '-'} ${normalizedUrl}`;
    const group = groups.get(label) || { label, values: [], errors: 0 };
    group.values.push(Number(point.data.value) || 0);
    if (Number(tags.status) >= 400 || tags.expected_response === 'false') group.errors += 1;
    groups.set(label, group);
  }

  const rows = Array.from(groups.values()).map((group) => {
    const count = group.values.length;
    const average = group.values.reduce((total, value) => total + value, 0) / count;
    const variance = group.values.reduce((total, value) => total + ((value - average) ** 2), 0) / count;
    return {
      label: group.label,
      samples: count,
      average,
      min: Math.min(...group.values),
      max: Math.max(...group.values),
      standardDeviation: Math.sqrt(variance),
      errorPercent: (group.errors / count) * 100,
      throughput: count,
    };
  });

  const summaryPath = path.join(targetDir, 'summary.json');
  let metrics = {};
  if (fs.existsSync(summaryPath)) {
    try {
      metrics = JSON.parse(fs.readFileSync(summaryPath, 'utf8')).metrics || {};
    } catch {
      metrics = {};
    }
  }

  const duration = metrics.http_req_duration || {};
  const requestsMetric = metrics.http_reqs || {};
  rows.push({
    label: 'TOTAL',
    samples: requestsMetric.count || rows.reduce((total, row) => total + row.samples, 0),
    average: duration.avg || 0,
    min: duration.min || 0,
    max: duration.max || 0,
    standardDeviation: 0,
    errorPercent: metrics.http_req_failed && metrics.http_req_failed.value ? metrics.http_req_failed.value * 100 : 0,
    throughput: requestsMetric.rate || 0,
  });

  const report = { rows };
  if (persist) writeSummaryHtml(report);
  return report;
}

function writeSummaryHtml(report) {
  fs.writeFileSync(path.join(reportDir, 'summary-report.html'), renderSummaryHtml(report), 'utf8');
}

function renderSummaryHtml(report) {
  const rows = report.rows.map((row) => `<tr><td>${row.label}</td><td>${row.samples}</td><td>${Number(row.average || 0).toFixed(2)}</td><td>${Number(row.min || 0).toFixed(2)}</td><td>${Number(row.max || 0).toFixed(2)}</td><td>${Number(row.standardDeviation || 0).toFixed(2)}</td><td>${Number(row.errorPercent || 0).toFixed(2)}%</td><td>${Number(row.throughput || 0).toFixed(2)}</td></tr>`).join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Summary Report</title><style>body{margin:0;background:#202124;color:#e8eaed;font:13px "Segoe UI",sans-serif;padding:24px}h1{font-size:20px;font-weight:500}.status{color:#aeb4bd;margin-bottom:16px}.table{width:100%;border-collapse:collapse;background:#292a2d}.table th,.table td{padding:9px 10px;border:1px solid #484a4f;text-align:right;white-space:nowrap}.table th:first-child,.table td:first-child{text-align:left}.table th{background:#303134;color:#aeb4bd;font-weight:500}.table tr:last-child{font-weight:700;background:#303134}</style></head><body><h1>Summary Report</h1><div class="status" id="status">Actualizando...</div><table class="table"><thead><tr><th>Label</th><th># Samples</th><th>Average (ms)</th><th>Min (ms)</th><th>Max (ms)</th><th>Std. Dev. (ms)</th><th>Error %</th><th>Throughput</th></tr></thead><tbody id="rows">${rows}</tbody></table><script>const rows=document.getElementById('rows');const status=document.getElementById('status');function n(v){return Number(v||0).toFixed(2)}function render(r){rows.innerHTML=r.rows.map(x=>'<tr><td>'+x.label+'</td><td>'+x.samples+'</td><td>'+n(x.average)+'</td><td>'+n(x.min)+'</td><td>'+n(x.max)+'</td><td>'+n(x.standardDeviation)+'</td><td>'+n(x.errorPercent)+'%</td><td>'+n(x.throughput)+'</td></tr>').join('');status.textContent=r.rows.length?'Prueba finalizada':'Esperando resultados...'}async function refresh(){try{const r=await fetch('/summary-data').then(x=>x.json());if(r.rows.length)render(r)}catch{status.textContent='Esperando al servidor...'}}refresh();setInterval(refresh,1000)</script></body></html>`;
}

function html() {
  return fs.readFileSync(path.join(reportDir, 'live.html'), 'utf8');
}

function startServer(port) {
  const server = http.createServer((request, response) => {
    if (request.url === '/events') {
      response.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });
      clients.add(response);
      for (const item of requests) {
        response.write(`data: ${JSON.stringify({ type: 'request', data: item })}\n\n`);
      }
      if (summaryReport) {
        response.write(`data: ${JSON.stringify({ type: 'summary', data: summaryReport })}\n\n`);
      }
      request.on('close', () => clients.delete(response));
      return;
    }

    if (request.url === '/health') {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ ok: true, port: activePort, running: Boolean(k6Process) }));
      return;
    }

    if (request.url === '/summary-data') {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify(summaryReport || { rows: [] }));
      return;
    }

    if (request.url === '/summary-report.html') {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end(renderSummaryHtml(summaryReport || { rows: [] }));
      return;
    }

    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(html());
  });

  server.once('error', (error) => {
    if ((error.code === 'EADDRINUSE' || error.code === 'EACCES') && port < 7199) {
      startServer(port + 1);
      return;
    }
    throw error;
  });

  server.listen(port, '127.0.0.1', () => {
    activePort = port;
    const url = `http://127.0.0.1:${port}`;
    console.log(`View Results Tree live: ${url}`);
    if (autoOpen) {
      exec(`start "" "${url}"`);
      exec(`start "" "${url}/summary-report.html"`);
    }
    startK6();
  });
}

startServer(requestedPort);

process.on('SIGINT', () => {
  if (k6Process && !k6Process.killed) k6Process.kill('SIGINT');
  process.exit(0);
});
