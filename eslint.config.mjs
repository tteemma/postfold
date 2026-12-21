import js from '@eslint/js';
import next from '@next/eslint-plugin-next';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import ts from 'typescript-eslint';

export default defineConfig([
    globalIgnores([
        '.next/**',
        '.data/**',
        '.taste-skill/**',
        'next-env.d.ts',
        'coverage/**',
        'playwright-report/**',
        'test-results/**',
    ]),
    js.configs.recommended,
    {
        files: ['**/*.{js,mjs,cjs}'],
        languageOptions: { globals: globals.node },
    },
    {
        files: ['**/*.{ts,mts,tsx}'],
        extends: [ts.configs.recommended],
        rules: {
            '@typescript-eslint/consistent-type-imports': 'error',
            'no-empty': ['error', { allowEmptyCatch: true }],
        },
    },
    {
        files: ['src/**/*.{ts,tsx}'],
        extends: [next.configs['core-web-vitals'], hooks.configs.flat.recommended],
    },
    prettier,
]);
