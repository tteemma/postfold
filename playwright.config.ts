import { randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';
export default defineConfig({
    testDir: './tests',
    testMatch: '**/*.spec.ts',
    forbidOnly: !!process.env.CI,
    workers: process.env.CI ? 2 : undefined,
    reporter: process.env.CI ? [['line'], ['html', { open: 'never' }]] : 'list',
    use: {
        baseURL: process.env.BASE_URL || 'http://localhost:3215',
        trace: process.env.CI ? 'retain-on-failure' : 'off',
        screenshot: 'only-on-failure',
    },
    webServer: process.env.BASE_URL
        ? undefined
        : [
              { command: 'node tests/smtp.mjs', port: 3219 },
              { command: 'node tests/api.mjs', port: 3217 },
              {
                  env: {
                      POSTFOLD_E2E: '1',
                      POSTFOLD_PUBLIC_URL: 'http://localhost:3215',
                      POSTFOLD_EMAIL_VERIFICATION: process.env.POSTFOLD_EMAIL_VERIFICATION ?? 'true',
                      SMTP_HOST: '127.0.0.1',
                      SMTP_PORT: '3218',
                      POSTFOLD_JWT_SECRET: randomBytes(32).toString('hex'),
                      POSTFOLD_AUTH_DB: join(tmpdir(), `postfold-test-${Date.now()}`, 'accounts.sqlite'),
                      POSTS_ORIGIN: `http://127.0.0.1:3217/run-${Date.now()}`,
                      S3_ENDPOINT: 'http://127.0.0.1:3217',
                      S3_BUCKET: 'fixtures',
                      AWS_REGION: 'us-east-1',
                      AWS_ACCESS_KEY_ID: 'fixture',
                      AWS_SECRET_ACCESS_KEY: 'fixture',
                  },
                  command: 'npm run dev -- --hostname localhost --port 3215',
                  url: 'http://localhost:3215',
                  timeout: 60000,
              },
          ],
    expect: { timeout: 15000 },
});
