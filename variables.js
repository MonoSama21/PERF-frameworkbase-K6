import http from 'k6/http';

//const hostname = "https://httpbin.org/post";
const hostname = `https://${__ENV.DOMAIN}`;

export default function () {
    console.log(`Hostname: ${hostname}`);
    let response = http.post(hostname, "Hola mundo");
}