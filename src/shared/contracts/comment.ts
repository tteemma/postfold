import { z } from 'zod';
import type { Account } from './account';

/** Входные данные API. Профиль автора и связи ответов добавляются только из локальных данных. */
export const commentSchema = z.object({
    id: z.number(),
    name: z.string(),
    body: z.string(),
    email: z.string(),
    subscribers: z.number().int().nonnegative().optional(),
});

/** Для локальной записи id назначает SQLite, а email содержит служебный адрес автора. */
export type CommentData = z.infer<typeof commentSchema> & {
    /** Профиль есть только у локальных публикаций. Их ID могут совпадать с ID из API. */
    author?: Account;
    /** Ключ корня local-{id} или remote-{id}. У корневого комментария отсутствует. */
    parentKey?: string;
    /** Номер правки. У исходного текста отсутствует или равен нулю. */
    revision?: number;
};
