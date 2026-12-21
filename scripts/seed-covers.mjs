import { HeadBucketCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import sources from '../src/server/covers/sources.json' with { type: 'json' };

const Bucket = process.env.S3_BUCKET;
if (!Bucket) throw new Error('Set S3_BUCKET to an existing bucket.');
const endpoint = process.env.S3_ENDPOINT;
const client = new S3Client({
    endpoint,
    forcePathStyle: !!endpoint,
    maxAttempts: 2,
});
for (let attempt = 0; ; attempt++) {
    try {
        await client.send(new HeadBucketCommand({ Bucket }));
        break;
    } catch (error) {
        if (attempt >= 15) throw error;
        await delay(1000);
    }
}

let skipped = 0;
const deadline = AbortSignal.timeout(60000);
async function seed(url, index) {
    const name = index + 1 + '.webp';
    const object = { Bucket, Key: 'covers/' + name };
    try {
        await client.send(new HeadObjectCommand(object));
        return;
    } catch (error) {
        if (error.$metadata?.httpStatusCode !== 404) throw error;
    }
    const body = process.argv[2] ? await readFile(process.argv[2] + '/' + name) : await download(url).catch(() => null);
    if (!body || body.toString('ascii', 0, 4) !== 'RIFF' || body.toString('ascii', 8, 12) !== 'WEBP') {
        skipped++;
        console.warn('Skipping unavailable cover', name);
        return;
    }
    await client.send(new PutObjectCommand({ ...object, Body: body, ContentType: 'image/webp' }));
    console.log('Uploaded', object.Key);
}

async function download(url) {
    for (let attempt = 0; ; attempt++) {
        try {
            const response = await fetch(url, {
                signal: AbortSignal.any([deadline, AbortSignal.timeout(20000)]),
            });
            if (!response.ok) throw new Error('Photo download failed: ' + response.status);
            return Buffer.from(await response.arrayBuffer());
        } catch (error) {
            if (deadline.aborted || attempt >= 2) throw error;
            await delay(1000 * (attempt + 1));
        }
    }
}
for (let start = 0; start < sources.length; start += 3) {
    await Promise.all(sources.slice(start, start + 3).map((url, i) => seed(url, start + i)));
}
console.log(sources.length - skipped, 'covers ready,', skipped, 'skipped');
