import { test, expect } from 'vitest';
import { threadsFor, sortedThreads, matches } from './threads';
import type { Filters, Sort, Thread } from './types';

function visibleThreads(threads: Thread[], sort: Sort, filters: Filters) {
    return sortedThreads(threads, sort).filter((thread) => matches(thread, filters));
}

const base = { name: 'Ana', email: 'ana@example.org', body: 'Hello' };
const original = [
    { ...base, id: 1, body: 'How\n are you?', subscribers: 45 },
    { ...base, id: 3, body: 'Идиот!', name: 'Bob' },
    { ...base, id: 2, body: 'Hello world', subscribers: 0 },
];
const author = { id: 7, name: 'Ana' };
const recent = [
    { ...base, id: 1, author, body: 'First' },
    { ...base, id: 2, author, body: 'Second?' },
];
const threads = threadsFor(
    original,
    {
        added: [...recent, ...recent.map((c, i) => ({ ...c, id: 3 + i, parentKey: 'remote-3' }))],
        liked: { 'remote-2': true },
    },
    author,
);

test('top counts likes and replies, newest uses submission order across both sources', () => {
    const keys = threads.map((t) => t.key);
    expect(visibleThreads(threads, 'top', {}).map((t) => t.key)).toEqual([
        'remote-3',
        'remote-2',
        'local-2',
        'local-1',
        'remote-1',
    ]);
    expect(visibleThreads(threads, 'newest', {}).map((t) => t.comment.body)).toEqual([
        'Second?',
        'First',
        'Идиот!',
        'Hello world',
        'How\n are you?',
    ]);
    expect(threads.map((t) => t.key)).toEqual(keys);
});

test('filters match whole words, normalized text, authors, replies and optional subscriber data', () => {
    expect(
        visibleThreads(threads, 'top', {
            offensive: true,
            replies: 'with',
            author: 'BOB',
        }),
    ).toEqual([threads[3]]);
    expect(
        visibleThreads(threads, 'top', {
            questions: true,
            replies: 'without',
            phrase: 'HOW are',
            author: 'ANA@',
        }),
    ).toEqual([threads[2]]);
    expect(
        visibleThreads(threads, 'newest', {
            mine: true,
            exclude: ' First, unrelated',
        }),
    ).toEqual([threads[0]]);
    expect(visibleThreads(threads, 'top', { subscribers: 1 })).toEqual([threads[2]]);
    expect(visibleThreads(threads, 'top', { questions: true, replies: 'with' })).toEqual([]);
    expect(
        visibleThreads(
            [
                {
                    ...threads[0],
                    comment: { ...recent[0], body: 'idiomatic words, глупость' },
                },
            ],
            'top',
            { offensive: true },
        ),
    ).toEqual([]);
});

test('merging a fresh server snapshot keeps one copy of each local record and separates equal IDs by source', () => {
    const remote = { ...base, id: 1 };
    const saved = { ...recent[0], body: 'Server snapshot' };
    const response = { ...recent[1], parentKey: 'local-1' };
    const viewer = { ...author, name: 'Renamed', avatar: '/photo.webp' };

    const result = threadsFor(
        [remote, saved, response],
        { added: [recent[0], response], liked: { 'remote-1': true } },
        viewer,
    );

    expect(result.map((thread) => thread.key)).toEqual(['local-1', 'remote-1']);
    expect(result[0].comment).toEqual({ ...saved, name: viewer.name, author: viewer });
    expect(result[0].replies).toEqual([{ ...response, name: viewer.name, author: viewer }]);
    expect(result[0].liked).toBe(false);
    expect(result[1].liked).toBe(true);
    expect(result[1].replies).toEqual([]);
});
