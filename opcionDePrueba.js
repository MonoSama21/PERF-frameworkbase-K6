//VU: 1
//duration: 1m (10s) Nuestro rango esta en 1min pero puede que termine antes por ejemplo en 10s
//iterations: 1

import http from 'k6/http';
import { sleep } from 'k6';

// Opcionalmente, puedes configurar las opciones de la prueba aquí
export let options = {
    vus: 10, // Número de usuarios virtuales
    duration: '5m', // Duración total de la prueba
    iterations: 40, // Número total de iteraciones a ejecutar
};

export default function () {
    http.get('https://jsonplaceholder.typicode.com/posts')
    sleep(1); // Simula un tiempo de espera de 1 segundo entre cada iteración
}


//datos de comparacion 