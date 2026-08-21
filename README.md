# Framework de Performance con k6 y TypeScript

Framework base para ejecutar pruebas de performance con k6 usando TypeScript, organizado por equipos y preparado para migrar funcionalidades desde JMeter.

Autor: Yrvin Pachas - QA Senior

## Objetivo

Este proyecto permite que diferentes equipos agreguen sus propios escenarios de performance sin mezclar responsabilidades. Cada equipo trabaja dentro de su carpeta en `teams/`, documenta sus flujos con archivos `.feature` y ejecuta sus escenarios con k6 desde un archivo `run.ts`.

## Requisitos

Instalar k6 en la maquina:

```powershell
k6 version
```

Instalar dependencias Node/TypeScript del proyecto:

```powershell
npm install
```

Si el proyecto aun no tiene `node_modules`, ejecutar desde la raiz:

```powershell
npm install -D typescript @types/k6
```

## Estructura del Proyecto

```txt
CURSO K6/
+-- environments/
|   +-- dev.ts
|   +-- int.ts
|   +-- uat.ts
|
+-- shared/
|   +-- auth/
|   |   +-- login.ts
|   +-- config/
|       +-- environment.ts
|       +-- urls.ts
|
+-- teams/
|   +-- Interpol/
|       +-- README.md
|       +-- run.ts
|       +-- features/
|       |   +-- INTERPOL-321-MigracionJava18.feature
|       +-- scenarios/
|           +-- login.scenario.ts
|
+-- package.json
+-- tsconfig.json
+-- README.md
```

## Donde Va Cada Archivo

| Ubicacion | Uso |
|---|---|
| `environments/` | Configuracion por ambiente: DEV, INT, UAT |
| `shared/auth/` | Funciones reutilizables de autenticacion |
| `shared/config/` | Carga de ambiente y URLs comunes |
| `teams/{equipo}/features/` | Documentacion BDD del escenario en formato `.feature` |
| `teams/{equipo}/scenarios/` | Implementacion tecnica del escenario en TypeScript |
| `teams/{equipo}/run.ts` | Punto de entrada para ejecutar los escenarios del equipo |

## Flujo Implementado

Actualmente el equipo `Interpol` tiene un flujo end to end contra DummyJSON:

```txt
1. POST /auth/login
2. POST /auth/products/add
3. GET  /auth/products/{id}
```

El login se ejecuta en `setup()` para obtener el token una sola vez antes de iniciar la carga. Luego los VUs ejecutan el flujo de productos usando ese token.

## Ejecutar Prueba

Ejecutar desde la raiz del proyecto:

```powershell
k6 run -e ENV=dev -e SCENARIO=flujo_e2e_productos teams\Interpol\run.ts
```

Ejecucion corta para validar rapido:

```powershell
k6 run --vus 1 --duration 3s -e ENV=dev -e SCENARIO=flujo_e2e_productos teams\Interpol\run.ts
```

## Ver Cada Llamada En Tiempo Real

Para ver en una pagina HTML cada endpoint que se va ejecutando, usar el dashboard live del proyecto:

```powershell
npm run live:interpol
```

Luego abrir en el navegador:

```txt
http://127.0.0.1:7070
```

La pagina muestra una fila por cada evento del flujo:

```txt
START POST /auth/login
END   POST /auth/login
START POST /auth/products/add
END   POST /auth/products/add
START GET  /auth/products/2
END   GET  /auth/products/2
```

Cada llamada muestra:

- Hora de ejecucion.
- Equipo.
- Escenario.
- Metodo.
- Endpoint.
- Status HTTP.
- Duracion en milisegundos.
- Resultado OK o fail.

Internamente esto funciona con eventos enviados desde k6 usando `console.log()` y un servidor Node local que los muestra por Server-Sent Events.

## Validar TypeScript

Para revisar que no existan errores rojos de TypeScript:

```powershell
.\node_modules\.bin\tsc --noEmit
```

Si VS Code sigue mostrando errores despues de corregirlos:

```txt
Ctrl + Shift + P
TypeScript: Restart TS Server
```

## Ambientes

Los ambientes se configuran en:

```txt
environments/dev.ts
environments/int.ts
environments/uat.ts
```

Ejemplo:

```ts
export default {
  baseUrl: 'https://dummyjson.com',
  loginUrl: 'https://dummyjson.com/auth/login',
};
```

El ambiente activo se selecciona con:

```powershell
-e ENV=dev
```

## Criterios de Performance

Los criterios estan definidos en `teams/Interpol/run.ts` usando `thresholds`.

Ejemplo:

```ts
thresholds: {
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<800'],
  'http_req_duration{endpoint:POST /auth/products/add}': ['avg<500', 'p(95)<700'],
  'http_req_duration{endpoint:GET /auth/products/{id}}': ['avg<350', 'p(95)<500'],
}
```

Cada request debe tener tags para obtener metricas por equipo, escenario y endpoint:

```ts
tags: {
  team: 'Interpol',
  scenario: 'flujo_e2e_productos',
  endpoint: 'POST /auth/products/add',
}
```

## Como Agregar Un Nuevo Equipo

Crear una carpeta dentro de `teams/`:

```txt
teams/NuevoEquipo/
+-- README.md
+-- run.ts
+-- features/
|   +-- mi-flujo.feature
+-- scenarios/
    +-- mi-flujo.scenario.ts
```

Reglas:

- El `.feature` describe el escenario funcional.
- El `.scenario.ts` implementa el flujo en k6.
- El `run.ts` registra y ejecuta los escenarios del equipo.
- Todo request debe incluir tags `team`, `scenario` y `endpoint`.
- Los SLA deben estar en `thresholds`.

## Relacion JMeter a k6

| JMeter | k6 |
|---|---|
| Thread Group | `options.scenarios`, `vus`, `duration`, `stages` |
| HTTP Request | `http.get`, `http.post`, `http.put`, `http.del` |
| Assertions | `check()` |
| Timers | `sleep()` |
| CSV Data Set Config | `SharedArray` + `open()` |
| User Defined Variables | `environments/*.ts` |
| Listeners | Summary de k6, JSON export, HTML report, Grafana |
| Setup Thread Group | `setup()` |
| TearDown Thread Group | `teardown()` |

## Notas

DummyJSON es un API publico y tiene rate limit. Por eso el escenario actual usa una pausa (`sleep`) para evitar errores por exceso de solicitudes durante las pruebas del curso.
