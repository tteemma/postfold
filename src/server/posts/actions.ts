'use server';
import { SourceError } from '../shared/json-placeholder';
import { pageOfPosts } from './index';
import type { LoadMoreResult } from './types';

/** Возвращает следующую порцию по числу уже показанных записей, проверяя смещение до запроса. */
export async function loadMore(offset: number): Promise<LoadMoreResult> {
    if (!Number.isSafeInteger(offset) || offset < 0) return { status: 'invalid' };
    try {
        return { status: 'ok', page: await pageOfPosts(offset) };
    } catch (error) {
        if (!(error instanceof SourceError)) throw error;
        return { status: 'unavailable' };
    }
}
