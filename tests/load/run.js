import http from 'k6/http';
import { sleep, check } from 'k6';
const profiles = {
    smoke: { vus: 5, duration: '1m' },
    normal: { vus: 50, duration: '10m' },
    high: { vus: 200, duration: '15m' },
    stress: { vus: 500, duration: '10m' },
    soak: { vus: 100, duration: '60m' },
    spike: {
        vus: 10,
        stages: [
            { duration: '1m', target: 500 },
            { duration: '1m', target: 500 },
            { duration: '1m', target: 10 },
        ],
    },
};
const profile = profiles[globalThis.__ENV.PROFILE];
if (!profile) throw Error('Unknown profile');
export const options = {
    ...profile,
    maxRedirects: 0,
    thresholds: {
        http_req_failed: [{ threshold: 'rate<0.001', abortOnFail: true, delayAbortEval: '10s' }],
        checks: ['rate==1'],
        http_req_duration: ['p(95)<800'],
    },
    summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};
export default function () {
    for (const [path, marker] of [
        ['/', 'Post title 1'],
        ['/post-1', 'Post title 1'],
        ['/post-1-comments', 'Comment 0'],
        ['/api/ready', 'ready'],
    ]) {
        const result = http.get('http://app:3000' + path, { timeout: '5s' });
        check(result, { [path]: (r) => r.status === 200 && r.body.includes(marker) });
        sleep(0.25);
    }
}
