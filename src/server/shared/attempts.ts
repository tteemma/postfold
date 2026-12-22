import 'server-only';
import { createHash } from 'node:crypto';
import { database } from './database';

const limits = { collection: 120, mail: 60, signup: 3, confirm: 5, login: 10, avatar: 10, comment: 30 };

/** Минутное окно для email при входе и ID аккаунта при записи. Сохраняет прежние ключи входа. */
export function allowAttempt(operation: keyof typeof limits, subject: string) {
    const key = operation === 'login' ? subject : operation + ':' + subject;
    const db = database();
    const now = Date.now();
    db.prepare('DELETE FROM attempts WHERE expires <= ?').run(now);
    const digest = createHash('sha256').update(key).digest('hex');
    return (
        db
            .prepare(
                `INSERT INTO attempts (digest,total,expires) VALUES (?,1,?)
    ON CONFLICT(digest) DO UPDATE SET total=total+1 WHERE total < ?`,
            )
            .run(digest, now + 60000, limits[operation]).changes === 1
    );
}
