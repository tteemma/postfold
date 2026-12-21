import { randomBytes } from 'node:crypto';
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    test: {
        projects: [
            {
                extends: true,
                test: {
                    name: 'frontend',
                    include: ['src/frontend/**/*.test.{ts,tsx}'],
                    environment: 'jsdom',
                    setupFiles: ['./tests/setup.ts'],
                },
            },
            {
                extends: true,
                test: {
                    name: 'server',
                    env: { POSTFOLD_JWT_SECRET: randomBytes(32).toString('hex') },
                    include: ['src/server/**/*.test.ts'],
                    environment: 'node',
                },
            },
        ],
    },
});
