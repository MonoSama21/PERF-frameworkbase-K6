import login from '../../../../shared/auth/login.js';
import { postProducts } from './1_POST_products.test.js';

const selectedScenario = __ENV.SCENARIO || 'secuencial';

const allScenarios = {
    secuencial: {
        executor: 'constant-vus',
        vus: 1,
        duration: '30s',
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
    const accessToken = login();
    
    //FLUJO SECUENCIAL
    postProducts(accessToken);
}