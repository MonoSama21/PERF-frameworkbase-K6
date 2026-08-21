# Ejecucion de `runner.js`

Guia para ejecutar el flujo CRUD de productos del equipo Team_A con k6.

## Requisitos

- Tener k6 instalado y disponible en el `PATH`.
- Tener acceso a Internet para consumir `https://dummyjson.com`.
- Ejecutar los comandos desde PowerShell.

Validar la instalacion:

```powershell
k6 version
```

Este proyecto usa JavaScript compatible con k6. No es necesario ejecutar `npm install` para este runner porque sus imports son archivos locales y k6 proporciona los modulos `k6/http` y `k6`.

## Ubicacion

El runner se encuentra en:

```text
squads/Team_A/features/JIRA-001-FlujoCRUD/runner.js
```

La forma recomendada es abrir PowerShell en la carpeta del runner:

```powershell
cd "C:\Users\Yrvin PS\Desktop\DEVQORA\PERF-frameworkbase-K6\squads\Team_A\features\JIRA-001-FlujoCRUD"
```

## Ejecucion normal

El escenario por defecto es `secuencial`:

```powershell
k6 run runner.js
```

Tambien se puede indicar explicitamente el escenario y el ambiente:

```powershell
k6 run --env ENV=DEV --env SCENARIO=secuencial runner.js
```

`ENV=DEV` es opcional actualmente porque `config/environments.js` usa `DEV` como valor por defecto.

## Escenarios disponibles

El valor de `SCENARIO` selecciona una entrada de `allScenarios` en `runner.js`.

| Escenario | Executor | Configuracion |
|---|---|---|
| `secuencial` | `constant-vus` | 1 VU durante 30 segundos y `gracefulStop` de 30 segundos |
| `carga` | `constant-vus` | 1 VU durante 60 segundos |
| `rampa` | `ramping-vus` | Sube a 10 VUs en 30 segundos y baja a 0 en otros 30 segundos |

Comandos:

```powershell
k6 run --env SCENARIO=secuencial runner.js
k6 run --env SCENARIO=carga runner.js
k6 run --env SCENARIO=rampa runner.js
```

Si se envia un nombre que no existe, `options.scenarios` queda configurado con un escenario invalido. Usar solamente los valores indicados en la tabla.

## Ejecucion rapida de validacion

Para comprobar imports, autenticacion y el request de productos sin esperar los 30 segundos:

```powershell
k6 run --vus 1 --iterations 1 --env SCENARIO=secuencial runner.js
```

Las opciones `--vus` y `--iterations` reemplazan la configuracion de `scenarios` para esa ejecucion. k6 mostrara una advertencia indicando que la configuracion de CLI prevalecio; es esperado en esta validacion corta.

## Ejecucion desde la raiz

Desde la raiz del repositorio tambien puede ejecutarse usando la ruta relativa:

```powershell
cd "C:\Users\Yrvin PS\Desktop\DEVQORA\PERF-frameworkbase-K6"
k6 run --env ENV=DEV --env SCENARIO=secuencial squads\Team_A\features\JIRA-001-FlujoCRUD\runner.js
```

Es importante que la ruta apunte al archivo `runner.js`, no a la carpeta del feature.

## Flujo ejecutado

Cada iteracion del runner realiza actualmente:

1. `POST https://dummyjson.com/auth/login` con el usuario `emilys`.
2. Obtiene el `accessToken` de la respuesta.
3. `POST https://dummyjson.com/products/add` usando el token Bearer.

Aunque existen los archivos `2_POST_products.test.js`, `3_PATCH_products.test.js` y `4_DELETE_products.test.js`, estan vacios y no son invocados por el runner actual. Por eso la ejecucion vigente cubre login y alta de producto, no un CRUD completo.

## Ambientes

La seleccion se realiza con `ENV` en `config/environments.js`:

```powershell
k6 run --env ENV=DEV runner.js
k6 run --env ENV=QA runner.js
k6 run --env ENV=PROD runner.js
```

Los tres ambientes apuntan actualmente a DummyJSON mediante `baseUrl`. `apiUrl` esta definido, pero el flujo de este runner no lo utiliza.

## Salida y resultado esperado

En la consola se debe observar:

- Una respuesta de login con `accessToken`.
- El mensaje `STEP 1: POST /products/add`.
- `http_req_failed: 0.00%` en una ejecucion exitosa.
- `checks_succeeded` para `Login successful`.

Para guardar el resumen en un archivo JSON:

```powershell
k6 run --env SCENARIO=secuencial --summary-export=summary.json runner.js
```

## Problemas frecuentes

### `runner.js couldn't be found`

La consola no esta ubicada en la carpeta correcta o la ruta es incorrecta. Usar `cd` a la carpeta del runner o ejecutar con la ruta relativa desde la raiz, como se muestra arriba.

### `moduleSpecifier ... shared/auth/login.js couldn't be found`

El runner debe conservar este import relativo:

```javascript
import login from '../../../../shared/auth/login.js';
```

La ruta cuenta cuatro niveles desde `JIRA-001-FlujoCRUD` hasta la raiz del repositorio.

### `unsupported protocol scheme` o URL `undefined`

Verificar que el request use `ENV.baseUrl` en minusculas. Esa es la propiedad exportada por `config/environments.js`.

### El login funciona pero el POST falla

Revisar conectividad con DummyJSON y confirmar que el request use el token recibido:

```javascript
'Authorization': `Bearer ${accessToken}`
```

DummyJSON es un servicio publico. No usar estos escenarios como una prueba de carga agresiva contra un servicio de terceros.

## Observaciones de mantenimiento

- Las credenciales de prueba estan escritas en `shared/auth/login.js`; no usar credenciales reales en el repositorio.
- `login.js` imprime el token en la consola. Para ambientes reales conviene eliminar ese log porque expone informacion sensible.
- Las funciones de POST, PATCH y DELETE todavia deben implementar sus checks HTTP antes de considerar completo el flujo CRUD.
