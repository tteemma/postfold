import 'server-only';
import { SourceError } from '../shared/json-placeholder';
import { storedComments } from './storage';
import { findComments } from './repository';

export async function getComments(postId: number) {
    try {
        const comments = await findComments(postId);
        return comments === null
            ? ({ status: 'missing' } as const)
            : ({
                  status: 'ok',
                  comments: [...comments, ...storedComments(postId)],
              } as const);
    } catch (error) {
        if (!(error instanceof SourceError)) throw error;
        return { status: 'unavailable' } as const;
    }
}
