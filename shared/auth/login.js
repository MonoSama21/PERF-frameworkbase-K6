import { login } from './1_login.js';

export default function () {
    const username = 'emilys';
    const password = 'emilyspass';

    const response = login(username, password);

    console.log(`Token: ${response.accessToken}`);
    return response.accessToken;
}