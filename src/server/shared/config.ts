import 'server-only';
import { z } from 'zod';

/** Без флага регистрация проходит сразу. Опечатка не должна молча отключить проверку. */
export function emailVerificationEnabled() {
    const value = process.env.POSTFOLD_EMAIL_VERIFICATION ?? 'false';
    if (value !== 'true' && value !== 'false') throw Error('Invalid POSTFOLD_EMAIL_VERIFICATION');
    return value === 'true';
}

/** Проверяет адрес приложения и ограничения боевого стенда независимо от отправки писем. */
export function publicUrl() {
    const url = new URL(process.env.POSTFOLD_PUBLIC_URL ?? '');
    if (
        !['http:', 'https:'].includes(url.protocol) ||
        url.pathname !== '/' ||
        url.search ||
        url.hash ||
        url.username ||
        url.password
    )
        throw Error('Invalid origin');
    if (
        process.env.POSTFOLD_ENV === 'production' &&
        (url.protocol !== 'https:' || process.env.POSTFOLD_E2E || process.env.POSTS_ORIGIN)
    )
        throw Error('Invalid production configuration');
    return url;
}

const config = z.object({
    SMTP_HOST: z.string().regex(/^[a-zA-Z0-9.-]+$/),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
    SMTP_USER: z.string().optional(),
    SMTP_PASSWORD: z.string().optional(),
    SMTP_FROM: z.email().optional(),
});

/** Проверяет доверенный origin и SMTP перед созданием заявки. В ошибки не включаются значения. */
export function mailConfig() {
    const result = config.safeParse(process.env);
    if (!result.success) throw Error('Missing mail configuration');
    const { SMTP_HOST: host, SMTP_PORT: port, SMTP_USER: user, SMTP_PASSWORD: pass, SMTP_FROM: from } = result.data;
    const url = publicUrl();
    const production = process.env.POSTFOLD_ENV === 'production';
    const local = ['localhost', '127.0.0.1'].includes(url.hostname) && ['127.0.0.1', 'mailpit'].includes(host);
    if (production && ['mailpit', 'localhost', '127.0.0.1'].includes(host))
        throw Error('Invalid production configuration');
    if (!local && (url.protocol !== 'https:' || !user || !pass || !from))
        throw Error('Invalid secure SMTP configuration');
    return { url, host, port, local, from: from ?? 'test@postfold.invalid', auth: local ? undefined : { user, pass } };
}
