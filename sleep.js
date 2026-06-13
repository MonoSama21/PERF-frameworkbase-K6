import http from 'k6/http';
import { check, sleep } from 'k6';

export default function () {
    let url = "https://httpbin.org/post";
    let response = http.post(url, "Hola mundo");
    
    check(response, {
        "Respuesta de la solicitud": (r) => r.body.includes("Hola mundo"),
    });
    sleep(5); // Simula un tiempo de espera de 5 segundos entre cada iteración
}