import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { expect, test } from 'vitest';

const layers = ['pages', 'widgets', 'features', 'entities', 'shared'];

function allowed(from: string, to: string, client: boolean) {
    const [root, layer, slice] = from.split('/');
    const [target, next, module, ...deep] = to.split('/');
    if (target === 'shared') return true;
    if (root === 'shared') return false;
    if (root === 'server') return target === 'server';
    if (target === 'app') return root === 'app';
    if (target === 'server') {
        if (module === 'actions' && !deep.length) return true;
        return !client && !module && (root === 'app' || root === 'instrumentation.ts' || layer === 'pages');
    }
    if (target !== 'frontend' || !layers.includes(next)) return false;
    if (root === 'frontend' && layer === next && slice === module) return true;
    if (root === 'frontend' && layers.indexOf(layer) >= layers.indexOf(next)) return false;
    return (next === 'shared' && module !== 'ui') || deep.length === 0;
}

test('application imports follow FSD layers and protect server internals', () => {
    const violations: string[] = [];
    for (const file of readdirSync('src', {
        recursive: true,
        encoding: 'utf8',
    })) {
        if (!/\.tsx?$/.test(file) || file.includes('.test.')) continue;
        const source = readFileSync(path.join('src', file), 'utf8');
        const from = file.split(path.sep).join('/');
        const client = /^\s*["']use client["']/.test(source);
        for (const { fileName } of ts.preProcessFile(source).importedFiles) {
            if (!fileName.startsWith('@/') && !fileName.startsWith('.')) continue;
            const to = fileName.startsWith('@/')
                ? fileName.slice(2)
                : path.posix.join(path.posix.dirname(from), fileName);
            if (!allowed(from, to, client)) violations.push(`${from} → ${to}`);
        }
    }
    expect(violations).toEqual([]);
});
