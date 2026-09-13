import http from 'k6/http';
import { check } from 'k6';
import { ENV } from '../../../../config/environments.js';
import { createdUser } from './1_POST_usuarios.test.js';

export function getUserById(authorizationToken, userId = createdUser._id) {

    const endpoint = `${ENV.baseUrl}/usuarios/${userId}`;

    const params = {
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authorizationToken}`
        }
    };

    console.log('═'.repeat(100));
    console.log('🚀 GET /usuarios/:id');
    console.log('═'.repeat(100));

    console.log(`🌐 URL:   ${endpoint}`);
    console.log(`📌 METHOD: GET`);
    console.log('📦 HEADERS:', JSON.stringify({
        'Content-Type': params.headers['Content-Type'],
        'Authorization': 'Bearer ***'
    }));
    console.log('─'.repeat(100));

    const res = http.get(endpoint, params);
    const responseBody = res.json();

    console.log('📥 RESPONSE');
    console.log(`📊 STATUS: ${res.status}`);
    console.log('📥 RESPONSE BODY:', JSON.stringify(responseBody));

    if (responseBody && responseBody._id) {
        createdUser._id = responseBody._id;
    }

    console.log('🆔 ID GUARDADO:', createdUser._id);
    console.log('═'.repeat(100));

    check(res, {
        'User retrieved successfully': (r) => r.status === 200
    });

    return {
        response: res,
        userId: createdUser._id,
        user: responseBody
    };
}
