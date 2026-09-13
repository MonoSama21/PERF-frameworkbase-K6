import http from 'k6/http';
import { ENV } from '../../config/environments.js';
import { check } from 'k6';

export function login(email, password) {

    //DEFINICIÓN DEL ENDPOINT
    const endpoint = `${ENV.baseUrl}/login`;

    //CONFIGURACIÓN DEL LOS HEADERS
    const params = {
        headers: {
            'Content-Type': 'application/json',
        },
    };

    //CONFIGURACIÓN DEL REQUEST
    const body = {
        email: email,
        password: password,
    };

    // ═══════════════════════════════════════════════
    // REQUEST
    // ═══════════════════════════════════════════════

    console.log('═'.repeat(100));
    console.log('🚀 FLUJO COMUN DE LOGIN');
    console.log('═'.repeat(100));

    console.log(`🌐 URL:   ${endpoint}`);
    console.log(`📌 METHOD: POST`);

    console.log('📦 HEADERS:', JSON.stringify(params.headers));

    console.log('📝 BODY:', JSON.stringify(body));

    console.log('─'.repeat(100));

    //ENVIO DE LA PETICIÓN
    const res = http.post(
        endpoint, 
        JSON.stringify(body), 
        params
    );

    const responseBody = res.json();

    // ═══════════════════════════════════════════════
    // RESPONSE
    // ═══════════════════════════════════════════════
    console.log('📥 RESPONSE');
    console.log(`📊 STATUS: ${res.status}`);
    console.log('📥 RESPONSE BODY:' , JSON.stringify(responseBody));
    
    console.log('═'.repeat(100));
    check(res, {
        'Login successful': (r) => r.status === 200,
    });

    return {
        authorization: responseBody.authorization
    };
}