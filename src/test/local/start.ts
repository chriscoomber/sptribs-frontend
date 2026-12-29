/** Runs the real app against the mock services. Usage: `yarn start-with-mocks`. See docs/running-and-testing.md. */
import { spawn } from 'child_process';

import { EXISTING_CASE, EXISTING_CASE_POSTCODE, FORBIDDEN_CASE, startMockServices } from './mock-services';

const APP_PORT = Number(process.env.PORT ?? 3001);
const MOCK_PORT = Number(process.env.MOCK_PORT ?? 4100);
const SERVER = 'src/main/server.ts';
const mock = `http://localhost:${MOCK_PORT}`;

startMockServices(MOCK_PORT);

// Node is run directly, not through yarn, so that stopping this script also stops the app.
const app = spawn(
  process.execPath,
  ['-r', 'ts-node/register/transpile-only', '-r', 'tsconfig-paths/register', SERVER],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'development',
      RATE_LIMITER_DISABLED: 'true',
      // Overrides every other config source, see https://github.com/node-config/node-config/wiki/Environment-Variables
      NODE_CONFIG: JSON.stringify({
        port: APP_PORT,
        loadSecretsWithAzureCli: false,
        services: {
          // The mocks accept any secret, but this one has to be valid base32 to generate a one-time password.
          authProvider: { url: `${mock}/s2s`, secret: 'JBSWY3DPEHPK3PXP' },
          idam: {
            authorizationURL: `${mock}/idam/o/authorize`,
            tokenURL: `${mock}/idam/o/token`,
            endSessionURL: `${mock}/idam/o/endSession`,
            hmctsToken: mock,
          },
          ccd: { url: `${mock}/ccd` },
          cdam: { url: `${mock}/cdam` },
          sptribs: { url: `${mock}/case-api` },
          equalityAndDiversity: { url: `${mock}/pcq`, enabled: true },
        },
        dynatrace: { dynatraceUrl: '' },
      }),
    },
  }
);

console.info(`App: http://localhost:${APP_PORT} (signs in automatically)`);
console.info(`Requests received by the mocks: ${mock}/__mock/calls`);
console.info(`Existing case ${EXISTING_CASE}, postcode ${EXISTING_CASE_POSTCODE}. Not authorised: ${FORBIDDEN_CASE}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => app.kill(signal));
}
app.on('exit', code => process.exit(code ?? 0));
