'use server';

import { SourceError } from '../shared/json-placeholder';
import { z } from 'zod';
import { getAccount } from '../auth';
import { saveComment, validParent } from './storage';
import { createComment } from './repository';

const fields = z.object({
    parentKey: z
        .string()
        .regex(/^(local|remote)-[1-9]\d{0,15}$/)
        .optional(),
    body: z.string().trim().min(1).max(2000),
});

export async function publish(postId: number, form: FormData) {
    if (!Number.isSafeInteger(postId) || postId < 1 || !(form instanceof FormData))
        return { status: 'invalid' } as const;
    const result = fields.safeParse(Object.fromEntries(form));
    if (!result.success) return { status: 'invalid' } as const;
    const account = await getAccount();
    if (!account || form.get('accountId') !== String(account.id)) return { status: 'unauthorized' } as const;
    const { body, parentKey } = result.data;
    try {
        if (parentKey && !(await validParent(postId, parentKey))) return { status: 'invalid' } as const;
        const confirmed = await createComment(postId, {
            body,
            name: account.name,
            email: `reader-${account.id}@example.invalid`,
        });
        const comment = saveComment(postId, account, confirmed, parentKey);
        return { status: 'ok', comment } as const;
    } catch (error) {
        if (!(error instanceof SourceError)) throw error;
        return { status: 'unavailable' } as const;
    }
}
