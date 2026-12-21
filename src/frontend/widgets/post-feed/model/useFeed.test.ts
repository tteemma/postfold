import { act, renderHook } from '@testing-library/react';
import { test, expect, vi } from 'vitest';
import { loadMore } from '@/server/posts/actions';
import { useFeed } from './useFeed';

vi.mock('@/server/posts/actions', () => ({ loadMore: vi.fn() }));

test('Show More keeps posts on failure and retries from the same offset', async () => {
    const posts = Array.from({ length: 12 }, (_, i) => ({
        id: i + 1,
        userId: 1,
        title: 'Title',
        body: 'Body',
    }));
    const last = { ...posts[0], id: 13 };
    vi.mocked(loadMore)
        .mockRejectedValueOnce(new Error('Offline'))
        .mockResolvedValueOnce({
            status: 'ok',
            page: { posts: [last], more: false },
        });
    const { result } = renderHook(() => useFeed({ posts, more: true }));
    await act(() => result.current.more());
    expect(result.current.page).toEqual({ posts, more: true });
    expect(result.current.error).toMatch(/try again/i);
    await act(() => result.current.more());
    expect(vi.mocked(loadMore).mock.calls).toEqual([[12], [12]]);
    expect(result.current.page).toEqual({ posts: [...posts, last], more: false });
    expect(result.current.error).toBe('');
});
