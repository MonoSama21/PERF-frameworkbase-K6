import http from 'k6/http';
import { check } from 'k6';
import { ENV } from '../../../../config/environments.js';
import { createdUser } from './1_POST_usuarios.test.js';
import { generateRandomEmail } from '../../../../shared/utils/randomEmail.js';

export function updateUser(authorizationToken, userId = createdUser._id) {

    const endpoint = `${ENV.baseUrl}/usuarios/${userId}`;

    const params = {
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authorizationToken}`
        }
    };

    const body = {
        nome: 'Fulano da Silva',
        email: generateRandomEmail(),
        password: 'teste',
        administrador: 'true'
    };

    console.log('═'.repeat(100));
    console.log('🚀 PUT /usuarios/:id');
    console.log('═'.repeat(100));

    console.log(`🌐 URL:   ${endpoint}`);
    console.log(`📌 METHOD: PUT`);
    console.log('📦 HEADERS:', JSON.stringify({
        'Content-Type': params.headers['Content-Type'],
        'Authorization': 'Bearer ***'
    }));
    console.log('📝 BODY:', JSON.stringify(body));
    console.log('─'.repeat(100));

    const res = http.put(
        endpoint,
        JSON.stringify(body),
        params
    );

    const responseBody = res.json();

    console.log('📥 RESPONSE');
    console.log(`📊 STATUS: ${res.status}`);
    console.log('📥 RESPONSE BODY:', JSON.stringify(responseBody));
    console.log('🆔 ID USADO:', userId);
    console.log('═'.repeat(100));

    check(res, {
        'User updated successfully': (r) => r.status === 200
    });

    return {
        response: res,
        userId: userId,
        updated: responseBody
    };
}
