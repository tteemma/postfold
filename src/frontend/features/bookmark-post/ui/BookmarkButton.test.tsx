import { render } from '../../../../../tests/render';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { BookmarkButton, BookmarksProvider } from '../index';

const post = { id: 9, userId: 1, title: 'Nesciunt iure', body: 'Example' };
afterEach(() => vi.restoreAllMocks());

function storedPosts(): unknown {
    const raw = localStorage.getItem('postfold');
    expect.assert(raw !== null);
    return JSON.parse(raw);
}

test('previously saved posts can be removed from the reader and added from a card', async () => {
    const user = userEvent.setup();
    localStorage.setItem('postfold', JSON.stringify([post]));
    render(
        <BookmarksProvider>
            <BookmarkButton post={post} />
            <BookmarkButton post={post} labelled />
        </BookmarksProvider>,
    );
    const [card, reader] = screen.getAllByRole('button', { name: 'Save post 9' });
    expect(reader).toHaveTextContent('Saved');
    for (const button of [card, reader]) {
        expect(button.querySelector('svg')).toHaveAttribute('fill', '#e11d36');
        expect(button.querySelector('svg')).toHaveAttribute('stroke', '#fff');
    }
    await user.click(reader);
    expect(card).toHaveAttribute('aria-pressed', 'false');
    expect(localStorage.getItem('postfold')).toBe('[]');
    await user.click(card);
    expect(reader).toHaveAttribute('aria-pressed', 'true');
    expect(storedPosts()).toEqual([post]);
});

test('a change in another tab updates the active reader', () => {
    render(
        <BookmarksProvider>
            <BookmarkButton post={post} labelled />
        </BookmarksProvider>,
    );
    localStorage.setItem('postfold', JSON.stringify([post]));
    fireEvent(window, new StorageEvent('storage', { key: 'postfold' }));
    expect(screen.getByRole('button')).toHaveTextContent('Saved');
    localStorage.clear();
    fireEvent(window, new StorageEvent('storage', { key: null }));
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
});

test('a failed storage write keeps the bookmark and reports an error', async () => {
    localStorage.setItem('postfold', JSON.stringify([post]));
    const user = userEvent.setup();
    render(
        <BookmarksProvider>
            <BookmarkButton post={post} />
        </BookmarksProvider>,
    );
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('Quota exceeded');
    });
    const button = screen.getByRole('button');
    await user.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t update');
});

test('saving another post retains usable bookmarks in a partially corrupted list', async () => {
    const older = { ...post, id: 7 };
    localStorage.setItem('postfold', JSON.stringify([older, null, {}, older]));
    const user = userEvent.setup();
    render(
        <BookmarksProvider>
            <BookmarkButton post={post} labelled />
        </BookmarksProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Save post 9' }));
    expect(storedPosts()).toEqual([post, older]);
});

test('storage events stop reading saved posts after the provider unmounts', () => {
    const { unmount } = render(
        <BookmarksProvider>
            <BookmarkButton post={post} />
        </BookmarksProvider>,
    );
    const read = vi.spyOn(Storage.prototype, 'getItem');
    fireEvent(window, new StorageEvent('storage', { key: 'postfold-theme' }));
    expect(read).not.toHaveBeenCalled();
    unmount();
    fireEvent(window, new StorageEvent('storage', { key: 'postfold' }));
    expect(read).not.toHaveBeenCalled();
});

test('unreadable storage can recover after a valid update in another tab', () => {
    localStorage.setItem('postfold', '{');
    render(
        <BookmarksProvider>
            <BookmarkButton post={post} />
        </BookmarksProvider>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('couldn’t be read');
    expect(localStorage.getItem('postfold')).toBe('{');
    localStorage.setItem('postfold', JSON.stringify([post]));
    fireEvent(window, new StorageEvent('storage', { key: 'postfold' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
});

test('saving before storage notification preserves another tab’s edits and the visible intent', async () => {
    const user = userEvent.setup();
    const other = { ...post, id: 5 };
    render(
        <BookmarksProvider>
            <BookmarkButton post={post} />
        </BookmarksProvider>,
    );
    localStorage.setItem('postfold', JSON.stringify([other]));
    await user.click(screen.getByRole('button'));
    expect(storedPosts()).toEqual([post, other]);
    localStorage.setItem('postfold', JSON.stringify([other]));
    await user.click(screen.getByRole('button'));
    expect(storedPosts()).toEqual([other]);
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
});

test('an unreadable collection cannot be overwritten by a click', async () => {
    const user = userEvent.setup();
    render(
        <BookmarksProvider>
            <BookmarkButton post={post} />
        </BookmarksProvider>,
    );
    localStorage.setItem('postfold', '{');
    await user.click(screen.getByRole('button'));
    expect(screen.getByRole('alert')).toHaveTextContent('couldn’t be read');
    expect(localStorage.getItem('postfold')).toBe('{');
});
