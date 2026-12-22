import 'server-only';
import { emailVerificationEnabled, mailConfig, publicUrl } from '../shared/config';
import { assertSessionConfig } from '../auth';
import { database } from '../shared/database';

function checkEndpoint(value: string | undefined) {
    if (!value) return;
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)
        throw new Error('Invalid endpoint');
}

/** Проверяет локальные зависимости без сетевых запросов. Причина отказа остаётся на сервере. */
export function isReady(requestId: string) {
    let stage = 'configuration';
    try {
        assertSessionConfig();
        if (emailVerificationEnabled()) mailConfig();
        else if (process.env.POSTFOLD_ENV === 'production' || process.env.POSTFOLD_PUBLIC_URL) publicUrl();
        checkEndpoint(process.env.POSTS_ORIGIN);
        checkEndpoint(process.env.S3_ENDPOINT);
        if (process.env.S3_ENDPOINT && !process.env.S3_BUCKET?.trim()) throw new Error('Missing bucket');
        stage = 'database';
        database().prepare('SELECT id FROM accounts LIMIT 1').get();
        return true;
    } catch {
        console.error(JSON.stringify({ event: 'readiness_failed', requestId, stage }));
        return false;
    }
}

/** Метрики доступны только в серверном журнале. Измеряем задержку запуска таймера раз в минуту. */
export function startDiagnostics() {
    const interval = 60000;
    let expected = performance.now() + interval;
    setInterval(() => {
        const now = performance.now();
        const { rss, heapUsed } = process.memoryUsage();
        console.info(
            JSON.stringify({
                event: 'runtime',
                level: 'info',
                rss,
                heapUsed,
                timerDelayMs: Math.max(0, Math.round(now - expected)),
                ready: isReady(crypto.randomUUID()),
            }),
        );
        expected = now + interval;
    }, interval).unref();
}
