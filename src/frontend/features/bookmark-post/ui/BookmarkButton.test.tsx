import { render } from '../../../../../tests/render';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { AccountContext, createAccountStore } from '@/frontend/entities/account';
import { bookmarks } from '@/server/bookmarks/actions';
import { BookmarkButton, BookmarksProvider } from '../index';

const post = { id: 9, userId: 1, title: 'Nesciunt iure', body: 'Example' };
const account = { id: 42, name: 'Reader' };

afterEach(() => {
    vi.unstubAllGlobals();
    vi.mocked(bookmarks).mockReset();
});

test('a guest opens sign-in without changing the saved state or the legacy collection', async () => {
    const user = userEvent.setup();
    const legacy = JSON.stringify([post]);
    localStorage.setItem('postfold', legacy);
    const session = createAccountStore(null);
    render(
        <AccountContext value={session}>
            <BookmarksProvider>
                <BookmarkButton post={post} />
            </BookmarksProvider>
        </AccountContext>,
    );
    const button = screen.getByRole('button', { name: 'Save post 9' });
    await user.click(button);
    expect(session.getState().mode).toBe('auth');
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(localStorage.getItem('postfold')).toBe(legacy);
    expect(bookmarks).not.toHaveBeenCalled();
});

test('two buttons display the same selected icon and undo an unsuccessful removal', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
        'fetch',
        vi.fn(async () => Response.json([post])),
    );
    vi.mocked(bookmarks).mockResolvedValueOnce(null).mockResolvedValueOnce([]).mockResolvedValueOnce([post]);
    render(
        <AccountContext value={createAccountStore(account)}>
            <BookmarksProvider account={account}>
                <BookmarkButton post={post} />
                <BookmarkButton post={post} />
            </BookmarksProvider>
        </AccountContext>,
    );
    const [card, reader] = screen.getAllByRole('button', { name: 'Save post 9' });
    await waitFor(() => expect(card).toHaveAttribute('aria-pressed', 'true'));
    for (const button of [card, reader]) {
        expect(button).toHaveAttribute('aria-pressed', 'true');
        expect(button.querySelector('svg')).toHaveAttribute('fill', '#e11d36');
        expect(button.querySelector('svg')).toHaveAttribute('stroke', '#fff');
    }
    await user.click(reader);
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t update');
    expect(card).toHaveAttribute('aria-pressed', 'true');
    await user.click(reader);
    await waitFor(() => expect(card).toHaveAttribute('aria-pressed', 'false'));
    await user.click(card);
    await waitFor(() => expect(reader).toHaveAttribute('aria-pressed', 'true'));
    expect(bookmarks).toHaveBeenLastCalledWith(account.id, [post], false);
});
