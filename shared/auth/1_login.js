import http from 'k6/http';
import { ENV } from '../../config/environments.js';
import { check } from 'k6';

export function login(username, password) {
    const payload = JSON.stringify({
        username: username,
        password: password,
        expiresInMins: 30
    });

    const res = http.post(`${ENV.baseUrl}/auth/login`, payload, {
        headers: {
            'Content-Type': 'application/json',
        },
    });

    const body = res.json();
    console.log(`Login response: ${JSON.stringify(body)}`);
    check(res, {
        'Login successful': (r) => r.status === 200,
    });

    return {
        accessToken: body.accessToken
    };
}