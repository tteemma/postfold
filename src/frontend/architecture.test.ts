import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { expect, test } from 'vitest';

const layers = ['pages', 'widgets', 'features', 'entities', 'shared'];

function allowed(from: string, to: string, client: boolean) {
    if (from === 'proxy.ts') return !client && to === 'server/auth';
    const [root, layer, slice] = from.split('/');
    const [target, next, module, ...deep] = to.split('/');
    if (target === 'shared') return root === 'shared' || to === 'shared/contracts';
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

function imports(from: string) {
    const source = readFileSync(path.join('src', from), 'utf8');
    const client = /^\s*["']use client["']/.test(source);
    return ts
        .preProcessFile(source)
        .importedFiles.map(({ fileName }) => fileName)
        .filter((name) => name.startsWith('@/') || name.startsWith('.'))
        .map((name) => ({
            client,
            relative: name.startsWith('.'),
            to: name.startsWith('@/') ? name.slice(2) : path.posix.join(path.posix.dirname(from), name),
        }));
}

test('application imports follow FSD layers and protect server internals', () => {
    const violations: string[] = [];
    for (const from of sourceFiles()) {
        for (const { to, client, relative } of imports(from)) {
            const slice = from.split('/').slice(0, 3).join('/');
            const internal = to === slice || to.startsWith(slice + '/');
            if (!allowed(from, to, client) || (from.startsWith('frontend/') && internal !== relative)) {
                violations.push(`${from} → ${to}`);
            }
        }
    }
    expect(violations).toEqual([]);
});

test('local modules have no circular dependencies, including type imports', () => {
    const files = new Set(sourceFiles());
    const visited = new Set<string>();
    const stack = new Set<string>();
    function visit(file: string) {
        if (stack.has(file)) throw new Error([...stack, file].join(' → '));
        if (visited.has(file)) return;
        stack.add(file);
        for (const { to } of imports(file)) {
            const target = [to + '.ts', to + '.tsx', to + '/index.ts'].find((path) => files.has(path));
            if (target) visit(target);
        }
        stack.delete(file);
        visited.add(file);
    }
    files.forEach(visit);
});

function sourceFiles() {
    return readdirSync('src', { recursive: true, encoding: 'utf8' })
        .filter((file) => /\.tsx?$/.test(file) && !file.includes('.test.'))
        .map((file) => file.split(path.sep).join('/'));
}

test('component styles live in styles modules and parameters use named object contracts', () => {
    const violations: string[] = [];
    for (const file of sourceFiles()) {
        const source = ts.createSourceFile(file, readFileSync(path.join('src', file), 'utf8'), ts.ScriptTarget.Latest);
        function check(node: ts.Node) {
            if (ts.isParameter(node) && node.type && hasObjectLiteral(node.type)) {
                violations.push(file + ' → inline parameter');
            }
            if (
                ts.isImportDeclaration(node) &&
                !file.endsWith('.styles.ts') &&
                ts.isStringLiteral(node.moduleSpecifier)
            ) {
                const library = node.moduleSpecifier.text;
                const bindings = node.importClause?.namedBindings;
                if (
                    library === '@emotion/styled' ||
                    (library === '@emotion/react' &&
                        bindings &&
                        ts.isNamedImports(bindings) &&
                        bindings.elements.some((name) =>
                            ['css', 'keyframes'].includes((name.propertyName ?? name.name).text),
                        ))
                ) {
                    violations.push(file + ' → ' + library);
                }
            }
            ts.forEachChild(node, check);
        }
        check(source);
    }
    expect(violations).toEqual([]);
});

function hasObjectLiteral(node: ts.Node): boolean {
    return ts.isTypeLiteralNode(node) || !!ts.forEachChild(node, (child) => hasObjectLiteral(child) || undefined);
}

test('серверные модули используют публичные входы соседей, общая инфраструктура не зависит от предметных модулей', () => {
    const violations: string[] = [];
    for (const file of sourceFiles().filter((file) => file.startsWith('server/'))) {
        const [, owner] = file.split('/');
        for (const { to } of imports(file)) {
            const [root, target, internal] = to.split('/');
            if (root !== 'server' || owner === target || target === 'shared') continue;
            if (owner === 'shared' || internal) violations.push(file + ' → ' + to);
        }
        const source = readFileSync(path.join('src', file), 'utf8');
        const dependencies = ts.preProcessFile(source).importedFiles.map((entry) => entry.fileName);
        if (dependencies.includes('node:sqlite') && owner !== 'shared') violations.push(file + ' → node:sqlite');
        if (
            dependencies.some((name) => ['node:sqlite', '../shared/database', '../shared/s3'].includes(name)) &&
            !dependencies.includes('server-only')
        )
            violations.push(file + ' → server-only');
    }
    expect(violations).toEqual([]);
});
