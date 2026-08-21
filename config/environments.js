const ENVIRONMENTS = {
  DEV: {
    baseUrl: 'https://dummyjson.com',
    apiUrl: 'http://localhost:3000/api',
  },
  QA: {
    baseUrl: 'https://dummyjson.com',
    apiUrl: 'http://dev.example.com/api',
  },
  PROD: {
    baseUrl: 'https://dummyjson.com',
    apiUrl: 'http://example.com/api',
  },
};

const env = __ENV.ENV || 'DEV';

if (!ENVIRONMENTS[env]) {
  throw new Error(`Ambiente no válido: ${env}. Usa: ${Object.keys(ENVIRONMENTS).join(', ')}`);
}

export const ENV = ENVIRONMENTS[env];