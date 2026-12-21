import 'server-only';
import { z } from 'zod';

/** Одно и то же нормализованное значение используется для поиска, регистрации и счётчика попыток. */
export const credentials = z.object({
    intent: z.enum(['register', 'login']),
    email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
    password: z.string().min(15).max(128),
});

/** Общие ограничения имени при регистрации и последующих правках профиля. */
export const displayName = z.string().trim().min(1).max(60);
