import { afterAll, afterEach, beforeEach, expect, test, vi } from 'vitest';
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { Readable } from 'node:stream';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GET } from '@/app/api/avatars/[id]/[file]/route';
import { database } from '../shared/database';
import { avatarUrl, migrateAvatars, readAvatar, saveProfile } from './index';
import { storedComments } from '../comments/storage';
const send = vi.hoisted(() => vi.fn());
vi.mock('../shared/s3', () => ({ objectStore: () => ({ send }) }));

vi.mock('server-only', () => ({}));
const dir = mkdtempSync(join(tmpdir(), 'postfold-avatar-'));
const original = Buffer.from('UklGRioAAABXRUJQVlA4IB4AAABwAQCdASoEAAMAAUAmJZwCdAFAAAD+89ra4GRZAAA=', 'base64');

beforeEach(() => {
    vi.stubEnv('POSTFOLD_AUTH_DB', join(dir, 'test.sqlite'));
    vi.stubEnv('S3_BUCKET', '');
    const db = database();
    db.exec(`
 DELETE FROM comments;
 DELETE FROM accounts;
 INSERT INTO accounts(id,name,email,salt,password_hash) VALUES (1,'Alex','private@example.org',X'00',X'00');
 CREATE TABLE IF NOT EXISTS avatars (account_id INTEGER PRIMARY KEY, image BLOB NOT NULL);
 DELETE FROM avatars;
 `);
    db.prepare('INSERT INTO avatars VALUES(1,?)').run(original);
});
afterEach(() => {
    send.mockReset();
    vi.unstubAllEnvs();
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

test('migrates legacy photos once and serves only the current photo without S3', async () => {
    await migrateAvatars();
    const db = database();
    const key = String(db.prepare('SELECT avatar_key FROM accounts').get()?.avatar_key);
    expect(db.prepare("SELECT name FROM sqlite_master WHERE name='avatars'").get()).toBeUndefined();
    expect(readFileSync(join(dir, key))).toEqual(original);
    await migrateAvatars();
    await saveProfile(1, 'New name', undefined);
    db.exec("INSERT INTO comments(post_id,account_id,body) VALUES (1,1,'Hello')");
    expect(storedComments(1)[0].author).toEqual({ id: 1, name: 'New name', avatar: '/api/' + key });
    const file = key.split('/')[2];
    expect(await readAvatar(1, file)).toEqual(original);
    expect(await readAvatar(2, file)).toBeNull();
    expect(await readAvatar(1, '../accounts.sqlite')).toBeNull();
    expect(avatarUrl(1, 'covers/1.webp')).toBeUndefined();
    await saveProfile(1, 'New name', null);
    expect(existsSync(join(dir, key))).toBe(false);
    expect(await readAvatar(1, file)).toBeNull();
});

test('an unsuccessful S3 verification preserves legacy bytes and allows a retry', async () => {
    vi.stubEnv('S3_BUCKET', 'test');
    send.mockResolvedValueOnce({})
        .mockResolvedValueOnce({
            ContentType: 'image/webp',
            Body: Readable.from(Buffer.from('broken')),
        })
        .mockResolvedValueOnce({});
    await expect(migrateAvatars()).rejects.toThrow('verification');
    expect(send).toHaveBeenCalledTimes(3);
    const db = database();
    expect(db.prepare('SELECT avatar_key FROM accounts').get()?.avatar_key).toBeNull();
    expect(db.prepare('SELECT image FROM avatars').get()?.image).toEqual(new Uint8Array(original));
    vi.stubEnv('S3_BUCKET', '');
    await migrateAvatars();
    const key = String(db.prepare('SELECT avatar_key FROM accounts').get()?.avatar_key);
    vi.stubEnv('S3_BUCKET', 'test');
    send.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({});
    await expect(saveProfile(1, 'Wrong name', original)).rejects.toThrow('Offline');
    expect(db.prepare('SELECT name,avatar_key FROM accounts').get()).toMatchObject({ name: 'Alex', avatar_key: key });
});

test('a failed SQLite update leaves the current avatar intact and removes only the new object', async () => {
    await migrateAvatars();
    const db = database();
    const current = String(db.prepare('SELECT avatar_key FROM accounts').get()?.avatar_key);
    const replacement = Buffer.from('replacement');
    vi.stubEnv('S3_BUCKET', 'test');
    send.mockResolvedValueOnce({})
        .mockResolvedValueOnce({
            ContentType: 'image/webp',
            Body: Readable.from(replacement),
        })
        .mockResolvedValueOnce({});
    db.exec(`CREATE TEMP TRIGGER reject_profile BEFORE UPDATE ON accounts
        BEGIN SELECT RAISE(ABORT, 'failed update'); END;`);
    try {
        await expect(saveProfile(1, 'Wrong name', replacement)).rejects.toThrow('failed update');
        expect(db.isTransaction).toBe(false);
        expect(db.prepare('SELECT name,avatar_key FROM accounts').get()).toMatchObject({
            name: 'Alex',
            avatar_key: current,
        });
        const next = send.mock.calls[0][0].input.Key;
        expect(next).not.toBe(current);
        expect(send.mock.calls.map(([command]) => command.constructor.name)).toEqual([
            'PutObjectCommand',
            'GetObjectCommand',
            'DeleteObjectCommand',
        ]);
        expect(send.mock.calls[2][0].input.Key).toBe(next);
        vi.stubEnv('S3_BUCKET', '');
        expect(await readAvatar(1, current.split('/')[2])).toEqual(original);
    } finally {
        db.exec('DROP TRIGGER reject_profile');
    }
});

test('migration rolls back removal of legacy bytes if the account already has a photo', async () => {
    const db = database();
    await saveProfile(1, 'Alex', original);
    const key = String(db.prepare('SELECT avatar_key FROM accounts').get()?.avatar_key);
    await expect(migrateAvatars()).rejects.toThrow('Avatar changed during migration');
    expect(db.prepare('SELECT image FROM avatars').get()?.image).toEqual(new Uint8Array(original));
    expect(await readAvatar(1, key.split('/')[2])).toEqual(original);
});

test('only the current avatar URL is cacheable and store failures are distinct from a missing photo', async () => {
    await migrateAvatars();
    const key = String(database().prepare('SELECT avatar_key FROM accounts').get()?.avatar_key);
    const file = key.split('/')[2];
    const read = () => GET(new Request('http://localhost/api/' + key), { params: Promise.resolve({ id: '1', file }) });
    const photo = await read();
    expect(photo.status).toBe(200);
    expect(photo.headers.get('Content-Type')).toBe('image/webp');
    expect(photo.headers.get('Cache-Control')).toBe('public, max-age=3600, immutable');
    expect(photo.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(Buffer.from(await photo.arrayBuffer())).toEqual(original);

    vi.stubEnv('S3_BUCKET', 'test');
    send.mockRejectedValueOnce(new Error('Offline'));
    const unavailable = await read();
    expect(unavailable.status).toBe(502);
    expect(unavailable.headers.get('Cache-Control')).toBe('no-store');

    vi.stubEnv('S3_BUCKET', '');
    await saveProfile(1, 'Alex', original);
    const previous = await read();
    expect(previous.status).toBe(404);
    expect(previous.headers.get('Cache-Control')).toBe('no-store');
    expect(existsSync(join(dir, key))).toBe(false);
});

test.each([
    ['text/plain', original.length],
    ['image/webp', 512 * 1024 + 1],
] as const)('a rejected S3 response releases the stream (%s, %i bytes)', async (ContentType, ContentLength) => {
    await migrateAvatars();
    const key = String(database().prepare('SELECT avatar_key FROM accounts').get()?.avatar_key);
    vi.stubEnv('S3_BUCKET', 'test');
    const body = Readable.from(original);
    send.mockResolvedValueOnce({ ContentType, ContentLength, Body: body });
    await expect(readAvatar(1, key.split('/')[2])).rejects.toThrow('Unexpected avatar object');
    expect(body.destroyed).toBe(true);
});

test.each([undefined, 10])('limits actual S3 bytes when the declared length is %s', async (ContentLength) => {
    await migrateAvatars();
    const key = String(database().prepare('SELECT avatar_key FROM accounts').get()?.avatar_key);
    vi.stubEnv('S3_BUCKET', 'test');
    const body = Readable.from([Buffer.alloc(512 * 1024), Buffer.alloc(1)]);
    send.mockResolvedValueOnce({ ContentType: 'image/webp', ContentLength, Body: body });
    await expect(readAvatar(1, key.split('/')[2])).rejects.toThrow('Unexpected avatar object');
    expect(body.destroyed).toBe(true);
});

test('accepts a chunked S3 object at the byte limit without a declared length', async () => {
    await migrateAvatars();
    const key = String(database().prepare('SELECT avatar_key FROM accounts').get()?.avatar_key);
    vi.stubEnv('S3_BUCKET', 'test');
    const first = Buffer.alloc(512 * 1024 - 1);
    const last = Buffer.from([1]);
    send.mockResolvedValueOnce({ ContentType: 'image/webp', Body: Readable.from([first, last]) });
    const result = await readAvatar(1, key.split('/')[2]);
    expect(result?.equals(Buffer.concat([first, last]))).toBe(true);
});
