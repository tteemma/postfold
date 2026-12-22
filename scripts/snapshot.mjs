import { DatabaseSync, backup } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, copyFile, lstat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { dirname, join } from 'node:path';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { pipeline } from 'node:stream/promises';
import { createWriteStream } from 'node:fs';

process.umask(0o077);
const [mode, source, target] = process.argv.slice(2);
if (!['backup', 'restore'].includes(mode) || !source || !target)
    throw Error('backup DB NEW_DIR | restore SNAPSHOT NEW_DIR');
const saving = mode === 'backup';
const root = saving ? target : source;
const dbFile = join(root, 'accounts.sqlite');
const manifest = join(root, 'manifest.json');
const metadata = saving
    ? {
          version: JSON.parse(await readFile(new URL('../package.json', import.meta.url))).version,
          revision: process.env.APP_REVISION || null,
          created: new Date().toISOString(),
          storage: process.env.S3_BUCKET ? 's3' : 'local',
          files: {},
      }
    : JSON.parse(await readFile(manifest));
async function digest(file) {
    if (!(await lstat(file)).isFile()) throw Error('Expected regular file');
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(file)) hash.update(chunk);
    return hash.digest('hex');
}
async function verify(key) {
    const sum = await digest(join(root, key));
    if (saving) metadata.files[key] = sum;
    else if (metadata.files[key] !== sum) throw Error('Checksum mismatch');
}
if (saving) {
    await mkdir(target, { mode: 0o700 });
    const db = new DatabaseSync(source, { readOnly: true });
    try {
        await backup(db, dbFile);
    } finally {
        db.close();
    }
}
await verify('accounts.sqlite');
const snapshot = new DatabaseSync(dbFile, { readOnly: true });
const keys = [];
try {
    if (
        snapshot.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok' ||
        snapshot.prepare('PRAGMA foreign_key_check').get()
    )
        throw Error('SQLite integrity');
    const schema = snapshot.prepare('PRAGMA user_version').get().user_version;
    if (saving) metadata.schema = schema;
    else if (metadata.schema !== schema) throw Error('Schema mismatch');
    for (const { id, avatar_key: key } of snapshot
        .prepare('SELECT id,avatar_key FROM accounts WHERE avatar_key IS NOT NULL')
        .all()) {
        if (!new RegExp('^avatars/' + id + '/[a-f0-9]{32}\\.webp$').test(key)) throw Error('Invalid avatar key');
        keys.push(key);
    }
} finally {
    snapshot.close();
}
if (metadata.storage === 's3') {
    const sources = JSON.parse(await readFile(new URL('../src/server/covers/sources.json', import.meta.url)));
    const count = saving ? sources.length : metadata.covers;
    if (!Number.isSafeInteger(count) || count < 1 || count > 10000) throw Error('Invalid cover count');
    metadata.covers = count;
    for (let i = 1; i <= count; i++) keys.push('covers/' + i + '.webp');
}
const endpoint = process.env.S3_ENDPOINT;
const s3 =
    saving && process.env.S3_BUCKET ? new S3Client({ endpoint, forcePathStyle: !!endpoint, maxAttempts: 2 }) : null;
for (const key of keys) {
    const file = join(root, key);
    if (saving) {
        await mkdir(dirname(file), { recursive: true });
        if (s3) {
            const result = await s3.send(new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }), {
                abortSignal: AbortSignal.timeout(15000),
            });
            if (result.ContentType !== 'image/webp') throw Error('Unexpected image type');
            await pipeline(result.Body, createWriteStream(file, { flags: 'wx' }));
        } else await copyFile(join(dirname(source), key), file);
    }
    await verify(key);
}
if (saving) await writeFile(manifest, JSON.stringify(metadata, null, 2), { flag: 'wx' });
else {
    if (Object.keys(metadata.files).length !== keys.length + 1) throw Error('Incomplete file list');
    await mkdir(target, { mode: 0o700 });
    for (const key of ['accounts.sqlite', ...keys]) {
        await mkdir(dirname(join(target, key)), { recursive: true });
        await copyFile(join(root, key), join(target, key));
        if ((await digest(join(target, key))) !== metadata.files[key]) throw Error('Restore mismatch');
    }
}
console.log(JSON.stringify({ event: mode + '_verified', schema: metadata.schema, images: keys.length }));
