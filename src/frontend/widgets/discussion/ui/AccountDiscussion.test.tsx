import { English, render } from '../../../../../tests/render';
import type { Account } from '@/shared/contracts';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import { AccountButton, AccountProvider } from '@/frontend/features/account';
import { Discussion } from './Discussion';
import { DiscussionProvider } from './DiscussionProvider';

vi.mock('@/server/auth/actions', () => ({ authenticate: vi.fn(), updateProfile: vi.fn(), logout: vi.fn() }));
vi.mock('@/server/comments/actions', () => ({
    publish: vi.fn(),
    reactions: vi.fn(async (id, keyPost, key, liked) => {
        const storage = id + '-' + keyPost;
        if (key) sessionStorage.setItem(storage, JSON.stringify({ [key]: liked }));
        return { liked: JSON.parse(sessionStorage.getItem(storage) ?? '{}'), totals: {} };
    }),
}));

test('server renders the supplied session independently for each tree', () => {
    const header = (account: Account | null) =>
        renderToString(
            <English>
                <AccountProvider account={account}>
                    <AccountButton />
                </AccountProvider>
            </English>,
        );
    expect(header({ id: 1, name: 'Alice' })).toContain('Account, Alice');
    expect(header(null)).toContain('Sign in');
});

test('profile refresh keeps the draft and viewer changes isolate likes and private text', async () => {
    const user = userEvent.setup();
    const view = (id: number, name: string) => (
        <AccountProvider account={{ id, name }}>
            <AccountButton />
            <DiscussionProvider>
                <Discussion id={9} comments={[{ id: 12, name: 'Alice', email: 'alice@example.org', body: 'Hello' }]} />
            </DiscussionProvider>
        </AccountProvider>
    );
    const { rerender } = render(view(1, 'Bob'));
    const like = () => screen.getByRole('button', { name: 'Like comment by Alice' });
    await user.click(like());
    await user.type(screen.getByLabelText('Comment'), 'Private');
    rerender(view(1, 'Robert'));
    expect(screen.getByRole('button', { name: 'Account, Robert' })).toBeVisible();
    expect(screen.getByLabelText('Comment')).toHaveValue('Private');
    rerender(view(2, 'Sam'));
    expect(like()).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByLabelText('Comment')).toHaveValue('');
    rerender(view(1, 'Robert'));
    expect(like()).toHaveAttribute('aria-pressed', 'true');
});
