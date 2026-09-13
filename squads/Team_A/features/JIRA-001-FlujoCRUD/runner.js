import login from '../../../../shared/auth/login.js';
import { postProducts } from './1_POST_usuarios.test.js';
import { getUserById } from './2_GET_usuarios.test.js';
import { updateUser } from './3_PUT_usuarios.test.js';
import { deleteUser } from './4_DELETE_usuarios.test.js';

const selectedScenario = __ENV.SCENARIO || 'secuencial';

const allScenarios = {
    secuencial: {
        executor: 'constant-vus',
        vus: 1,
        duration: '10s',
        gracefulStop: '30s',
    },
    carga: {
        executor: 'constant-vus',
        vus: 1,
        duration: '60s',
    },
    rampa: {
        executor: 'ramping-vus',
        stages: [
            { duration: '30s', target: 10 },
            { duration: '30s', target: 0 }
        ]
    }

};

export const options = {
    scenarios: {
        [selectedScenario]: allScenarios[selectedScenario],
    },
};

export default function () {
    const authorization = login();
    console.log(`Authorization: ${authorization}`);

    const created = postProducts(authorization);
    const userId = created.userId;

    getUserById(authorization, userId);
    updateUser(authorization, userId);
    deleteUser(authorization, userId);
}