import { renderHook } from '../../../../../tests/render';
import { act } from '@testing-library/react';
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

test('a saved preference falls back to Show More without IntersectionObserver', () => {
    localStorage.setItem('postfold-infinite-scroll', 'true');
    vi.stubGlobal('IntersectionObserver', undefined);
    try {
        const { result } = renderHook(() => useFeed({ posts: [], more: false }));
        expect(result.current.ready).toBe(true);
        expect(result.current.infinite).toBe(false);
        expect(result.current.canObserve).toBe(false);
    } finally {
        vi.unstubAllGlobals();
    }
});

test('infinite scroll works in memory when storage is blocked', () => {
    vi.stubGlobal('IntersectionObserver', class {});
    vi.stubGlobal('localStorage', undefined);
    try {
        const { result } = renderHook(() => useFeed({ posts: [], more: false }));
        expect(result.current.infinite).toBe(false);
        act(() => result.current.toggleInfinite());
        expect(result.current.infinite).toBe(true);
    } finally {
        vi.unstubAllGlobals();
    }
});

test('changing infinite scroll in another tab keeps an unsaved layout', () => {
    const { result } = renderHook(() => useFeed({ posts: [], more: false }));
    const blocked = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('Quota exceeded');
    });
    try {
        act(() => result.current.changeView('list'));
    } finally {
        blocked.mockRestore();
    }
    act(() => {
        window.dispatchEvent(new StorageEvent('storage', { key: 'postfold-infinite-scroll' }));
    });
    expect(result.current.view).toBe('list');
    act(() => {
        window.dispatchEvent(new StorageEvent('storage', { key: null }));
    });
    expect(result.current.view).toBe('grid');
});
