import { expect, test } from 'vitest';
import { isSaved, commentsUrl, parsePostSlug, postUrl } from './routes';

test('post links round-trip through the single dynamic segment', () => {
    expect(postUrl(9)).toBe('/post-9');
    expect(commentsUrl(9)).toBe('/post-9-comments');
    expect(parsePostSlug(postUrl(9).slice(1))).toEqual({
        id: 9,
        comments: false,
    });
    expect(parsePostSlug(commentsUrl(9).slice(1))).toEqual({
        id: 9,
        comments: true,
    });
});
test.each(['post-0', 'post-1-comments-extra', 'post-01', 'posts/1', 'post-9007199254740992'])('rejects %s', (slug) =>
    expect(parsePostSlug(slug)).toBeNull(),
);

test('server and header require one unambiguous saved parameter', () => {
    expect(isSaved('1')).toBe(true);
    expect(isSaved(['1'])).toBe(true);
    expect(isSaved(['1', '0'])).toBe(false);
    expect(isSaved(undefined)).toBe(false);
});
