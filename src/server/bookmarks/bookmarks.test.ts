import 'server-only';
import { expect, test, vi } from 'vitest';
import { database } from '../shared/database';
import { bookmarks } from './actions';
vi.mock('server-only', () => ({}));
const viewer = { id: 1 };
vi.mock('../auth', () => ({ getAccount: async () => viewer }));
test('импорт атомарен, идемпотентен и привязан к активной сессии', async () => {
    vi.stubEnv('POSTFOLD_AUTH_DB', ':memory:');
    const db = database();
    db.exec("INSERT INTO accounts VALUES(1,'A','a',X'00',X'00',NULL),(2,'B','b',X'00',X'00',NULL)");
    const post = { id: 1, userId: 2, title: 'Title', body: 'Body' };
    await Promise.all([bookmarks(1, [post]), bookmarks(1, [post, post])]);
    expect(await bookmarks(1)).toEqual([post]);
    expect(
        await bookmarks(1, [
            { ...post, id: 2 },
            { ...post, id: -3 },
        ]),
    ).toBeNull();
    expect(await bookmarks(1)).toEqual([post]);
    viewer.id = 2;
    expect(await bookmarks(1, [post], true)).toBeNull();
    expect(await bookmarks(2)).toEqual([]);
    viewer.id = 1;
    expect(await bookmarks(1)).toEqual([post]);
    expect(await bookmarks(1, [post], true)).toEqual([]);
    expect(await bookmarks(1, [post], true)).toEqual([]);
    vi.unstubAllEnvs();
});
