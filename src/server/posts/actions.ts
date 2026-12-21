'use server';
import { SourceError } from '../shared/json-placeholder';
import { pageOfPosts } from './index';

export async function loadMore(offset: number) {
    if (!Number.isSafeInteger(offset) || offset < 0) return { status: 'invalid' } as const;
    try {
        return { status: 'ok', page: await pageOfPosts(offset) } as const;
    } catch (error) {
        if (!(error instanceof SourceError)) throw error;
        return { status: 'unavailable' } as const;
    }
}
