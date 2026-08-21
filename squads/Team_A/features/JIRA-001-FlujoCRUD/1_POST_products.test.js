import http from 'k6/http';
import { check, sleep, fail } from 'k6';
import { ENV } from '../../../../config/environments.js';

export function postProducts(accessToken) {
    console.log("🚀 STEP 1: POST /products/add");

    const body = JSON.stringify({
        "title": "Blass Academy",
        "description": "Somos Blass Academy",
        "category": "courses",
        "price": 3.99,
        "rating": 4.95,
        "stock": 30
    });

    const res = http.post(`${ENV.baseUrl}/products/add`, body, {
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`
        }
    });
    console.log("RESPONSE: " + JSON.stringify(res.body));
}