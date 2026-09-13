import http from 'k6/http';
import { check } from 'k6';
import { ENV } from '../../../../config/environments.js';
import { generateRandomEmail } from '../../../../shared/utils/randomEmail.js';

export const createdUser = {
    _id: null
};

export function postProducts(authorizationToken) {

    // DEFINICIÓN DEL ENDPOINT
    const endpoint = `${ENV.baseUrl}/usuarios`;

    // CONFIGURACIÓN DE LOS HEADERS
    const params = {
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authorizationToken}`
        }
    };

    // CONFIGURACIÓN DEL REQUEST
    const body = {
        nome: 'Fulano da Silva',
        email: generateRandomEmail(),
        password: 'teste',
        administrador: 'true'
    };

    console.log('═'.repeat(100));
    console.log('🚀 POST /usuarios');
    console.log('═'.repeat(100));

    console.log(`🌐 URL:   ${endpoint}`);
    console.log(`📌 METHOD: POST`);

    console.log('📦 HEADERS:', JSON.stringify({
        'Content-Type': params.headers['Content-Type'],
        'Authorization': 'Bearer ***'
    }));

    console.log('📝 BODY:', JSON.stringify(body));
    console.log('─'.repeat(100));

    const res = http.post(
        endpoint,
        JSON.stringify(body),
        params
    );

    const responseBody = res.json();

    console.log('📥 RESPONSE');
    console.log(`📊 STATUS: ${res.status}`);
    console.log('📥 RESPONSE BODY:', JSON.stringify(responseBody));

    createdUser._id = responseBody._id || null;
    console.log('🆔 ID GUARDADO:', createdUser._id);

    console.log('═'.repeat(100));

    check(res, {
        'User created successfully': (r) => r.status === 201
    });

    return {
        response: res,
        userId: createdUser._id
    };
}