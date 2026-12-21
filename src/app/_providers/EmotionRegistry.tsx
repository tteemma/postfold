'use client';
import type { AppContentProps } from './types';
import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import { useServerInsertedHTML } from 'next/navigation';
import { useState } from 'react';

function createRegistry() {
    const cache = createCache({ key: 'pf' });
    cache.compat = true;
    const insert = cache.insert;
    const names: string[] = [];
    cache.insert = (selector, serialized, ...args) => {
        if (typeof window === 'undefined' && cache.inserted[serialized.name] === undefined) names.push(serialized.name);
        return insert(selector, serialized, ...args);
    };
    return { cache, flush: () => names.splice(0) };
}

/** Вставляет только новые правила текущего потока SSR, сохраняя их порядок для гидратации. */
export function EmotionRegistry({ children }: AppContentProps) {
    const [{ cache, flush }] = useState(createRegistry);
    useServerInsertedHTML(() => {
        const names = flush();
        if (!names.length) return null;
        const css = names.map((name) => cache.inserted[name]).join('');
        return <style data-emotion={cache.key + ' ' + names.join(' ')} dangerouslySetInnerHTML={{ __html: css }} />;
    });
    return <CacheProvider value={cache}>{children}</CacheProvider>;
}
