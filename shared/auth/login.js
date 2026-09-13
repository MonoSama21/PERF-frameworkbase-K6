import { login } from './1_login.js';

export default function () {
    const email = 'fulano@qa.com';
    const password = 'teste';

    const response = login(email, password);
    return response.authorization;
}