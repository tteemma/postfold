import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { database } from '../shared/database';

/** Имена cookie текущей пары и сессии до миграции. */
export const ACCESS = 'postfold_access';
export const REFRESH = 'postfold_refresh';
export const LEGACY = 'postfold_session';

const ACCESS_MS = 15 * 60 * 1000;
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

/** В БД попадает только отпечаток. Отсутствующий токен не совпадает ни с одной строкой. */
export function digest(token?: string) {
    return token ? createHash('sha256').update(token).digest('hex') : null;
}

const ISSUER = 'postfold';
type Purpose = 'access' | 'refresh';

function secret() {
    const value = process.env.POSTFOLD_JWT_SECRET;
    if (!value || !/^[a-f0-9]{64}$/i.test(value))
        throw new Error('POSTFOLD_JWT_SECRET must contain 64 hexadecimal characters');
    return Buffer.from(value, 'hex');
}

/** Останавливает вход до записи аккаунта, если сервер не настроен для подписи. */
export function assertSessionConfig() {
    secret();
}

function seconds(ms: number) {
    return Math.floor(ms / 1000);
}

function generate(accountId: number, now: number, expires: number) {
    const key = secret();
    const accessExpires = Math.min(now + ACCESS_MS, expires);
    function sign(purpose: Purpose, deadline: number) {
        return jwt.sign({ iat: seconds(now), exp: seconds(deadline) }, key, {
            algorithm: 'HS256',
            issuer: ISSUER,
            audience: purpose,
            subject: String(accountId),
            jwtid: randomBytes(32).toString('hex'),
        });
    }
    return { access: sign('access', accessExpires), refresh: sign('refresh', expires), expires, accessExpires };
}

function verify(token: string, purpose: Purpose, now: number) {
    const key = secret();
    const clockTimestamp = seconds(now);
    try {
        const claims = jwt.verify(token, key, {
            algorithms: ['HS256'],
            issuer: ISSUER,
            audience: purpose,
            clockTimestamp,
        });
        if (typeof claims === 'string') return;
        const { aud, sub, jti, iat, exp } = claims;
        const lifetime = purpose === 'access' ? ACCESS_MS : SESSION_MS;
        if (
            aud !== purpose ||
            typeof sub !== 'string' ||
            !/^[1-9][0-9]*$/.test(sub) ||
            !Number.isSafeInteger(Number(sub)) ||
            typeof jti !== 'string' ||
            !/^[a-f0-9]{64}$/.test(jti) ||
            typeof iat !== 'number' ||
            !Number.isSafeInteger(iat) ||
            iat > clockTimestamp ||
            typeof exp !== 'number' ||
            !Number.isSafeInteger(exp) ||
            exp <= iat ||
            exp - iat > seconds(lifetime)
        )
            return;
        return Number(sub);
    } catch {
        // При повреждённом JSON библиотека может выбросить и SyntaxError.
        return;
    }
}

/** Возвращает профиль только для подписанного access активной сессии, иначе undefined. */
export function activeAccount(access?: string) {
    if (!access) return;
    const now = Date.now();
    const id = verify(access, 'access', now);
    if (!id) return;
    return database()
        .prepare(
            `SELECT id,name,avatar_key FROM accounts JOIN sessions ON accounts.id=sessions.account_id
         WHERE account_id=? AND access_digest=? AND access_expires>? AND expires>?`,
        )
        .get(id, digest(access), now, now);
}

/** Создаёт независимую пару с абсолютным сроком в миллисекундах Unix. */
export function issue(accountId: number) {
    const now = Date.now();
    const pair = generate(accountId, now, now + SESSION_MS);
    const db = database();
    db.prepare('DELETE FROM sessions WHERE expires <= ?').run(now);
    db.prepare(
        'INSERT INTO sessions (digest, account_id, expires, access_digest, access_expires) VALUES (?,?,?,?,?)',
    ).run(digest(pair.refresh), accountId, pair.expires, digest(pair.access), pair.accessExpires);
    return pair;
}

/** Возвращает новую пару только победителю обмена. Старый ключ пригоден лишь для одновременного выхода. */
export function rotate(access?: string, refresh?: string, legacy?: string) {
    const token = refresh || legacy;
    if (!token || activeAccount(access)) return;
    const now = Date.now();
    const opaque = !refresh || /^[a-f0-9]{64}$/i.test(refresh);
    const subject = opaque ? undefined : verify(token, 'refresh', now);
    if (!opaque && !subject) return;

    const db = database();
    const fingerprint = digest(token);
    const row = db
        .prepare('SELECT account_id, expires FROM sessions WHERE digest=? AND expires>? AND (access_digest IS NULL)=?')
        .get(fingerprint, now, refresh ? 0 : 1);
    if (!row || (subject && row.account_id !== subject)) return;
    const expires = Number(row.expires);
    if (seconds(expires) <= seconds(now)) return;
    const pair = generate(Number(row.account_id), now, expires);
    const result = db
        .prepare(
            `UPDATE sessions SET previous_digest=digest, digest=?, access_digest=?, access_expires=?
         WHERE digest=? AND account_id=? AND expires=? AND expires>?`,
        )
        .run(
            digest(pair.refresh),
            digest(pair.access),
            pair.accessExpires,
            fingerprint,
            row.account_id,
            expires,
            Date.now(),
        );
    if (result.changes === 1) return pair;
}

/** Отзывает пару также при потере access или гонке выхода с обновлением. */
export function revoke(access?: string, refresh?: string, legacy?: string) {
    if (!access && !refresh && !legacy) return;
    database()
        .prepare(`DELETE FROM sessions WHERE access_digest=? OR digest IN (?,?) OR previous_digest IN (?,?)`)
        .run(digest(access), digest(refresh), digest(legacy), digest(refresh), digest(legacy));
}

/** Обе cookie получают абсолютный срок из SQLite. Локальная разработка допускает HTTP. */
export function sessionCookies(pair: ReturnType<typeof issue>, origin: string) {
    const options = {
        httpOnly: true,
        path: '/',
        sameSite: 'lax' as const,
        secure:
            process.env.POSTFOLD_ENV === 'production' ||
            !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(process.env.POSTFOLD_PUBLIC_URL || origin),
    };
    return [
        { name: ACCESS, value: pair.access, options: { ...options, expires: new Date(pair.accessExpires) } },
        { name: REFRESH, value: pair.refresh, options: { ...options, expires: new Date(pair.expires) } },
    ];
}
