import 'server-only';
import { z } from 'zod';
import type { Account } from '@/shared/contracts';
import type { Publication } from './types';

/** Из формы принимаем только текст и необязательный ключ корня. Данные автора задаёт сервер. */
export const commentFields = z.object({
    parentKey: z
        .string()
        .regex(/^(local|remote)-[1-9]\d{0,15}$/)
        .optional(),
    body: z.string().trim().min(1).max(2000),
});

/** Служебный адрес одинаков при отправке в API и повторном чтении из SQLite. */
export function publicationFor(author: Account, body: string): Publication {
    return { body, name: author.name, email: `reader-${author.id}@example.invalid` };
}
