import { render } from '../../../../../tests/render';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import { AccountContext, createAccountStore } from '@/frontend/entities/account';
import { publish } from '@/server/comments/actions';

import { DiscussionProvider } from './DiscussionProvider';
import { Discussion } from './Discussion';
import { DiscussionSkeleton } from './DiscussionSkeleton';

vi.mock('@/server/comments/actions', () => ({
    publish: vi.fn(),
    reactions: vi.fn(async (id, keyPost, key, liked) => {
        const storage = id + '-' + keyPost;
        if (key) sessionStorage.setItem(storage, JSON.stringify({ [key]: liked }));
        return { liked: JSON.parse(sessionStorage.getItem(storage) ?? '{}'), totals: {} };
    }),
}));

const previous = {
    id: 12,
    name: 'Alice',
    email: 'alice@example.org',
    body: 'Previous comment',
};
const draft = { name: 'Bob', email: 'bob@example.org', body: 'New comment' };

beforeEach(() => {
    vi.mocked(publish).mockReset();
    openAuth.mockReset();
});

test('loading discussion presents one status and no inactive controls', () => {
    render(<DiscussionSkeleton />);
    expect(screen.getByRole('status', { name: 'Loading comments' })).toBeVisible();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
});

const account = { id: 23, name: draft.name };
const openAuth = vi.fn();

function accountStore(profile: typeof account | null) {
    const store = createAccountStore(profile);
    store.setState({ openAuth });
    return store;
}

test('guests can open the discussion and are prompted to sign in for comments and replies', async () => {
    const user = userEvent.setup();
    render(
        <AccountContext value={accountStore(null)}>
            <DiscussionProvider>
                <Discussion id={9} comments={[previous]} compact />
            </DiscussionProvider>
        </AccountContext>,
    );
    expect(screen.getByRole('link', { name: '1 comment' })).toHaveAttribute('href', '/post-9-comments');
    await user.click(screen.getByRole('button', { name: 'Add a comment…' }));
    await user.click(screen.getByRole('button', { name: 'Reply' }));
    expect(openAuth).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(publish).not.toHaveBeenCalled();
});

async function compose() {
    const user = userEvent.setup();
    render(
        <AccountContext value={accountStore(account)}>
            <DiscussionProvider>
                <Discussion id={9} comments={[previous]} />
            </DiscussionProvider>
        </AccountContext>,
    );
    const body = screen.getByRole('textbox', { name: 'Comment' });
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    await user.click(body);
    const submit = screen.getByRole('button', { name: 'Post comment' });
    expect(submit).toBeDisabled();
    await user.type(body, draft.body);
    return { user, body, submit };
}

test('sends the draft once and waits for confirmation before showing it', async () => {
    const request = Promise.withResolvers<Awaited<ReturnType<typeof publish>>>();
    vi.mocked(publish).mockReturnValueOnce(request.promise);
    const { user, body, submit } = await compose();
    await user.click(submit);

    expect(submit).toBeDisabled();
    expect(submit).toHaveAttribute('aria-busy', 'true');
    expect(body).toHaveValue(draft.body);
    expect(body).toBeDisabled();
    expect(screen.queryByText(draft.body, { selector: 'p' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading')).toHaveTextContent('1 comment');
    await user.click(submit);
    expect(publish).toHaveBeenCalledTimes(1);
    const [postId, fields] = vi.mocked(publish).mock.calls[0];
    expect(postId).toBe(9);
    expect(Object.fromEntries(fields)).toEqual({
        accountId: '23',
        body: draft.body,
    });

    request.resolve({
        status: 'ok',
        comment: { id: 501, author: account, ...draft },
    });
    await screen.findByText('Comment posted.');
    expect(screen.getByRole('heading')).toHaveTextContent('2 comments');
    expect(screen.getByText(draft.body)).toAppearBefore(screen.getByText(previous.body));
    expect(body).toHaveValue('');
    expect(submit).not.toBeInTheDocument();
});

test('keeps the draft after a failed action and permits retry', async () => {
    vi.mocked(publish)
        .mockRejectedValueOnce(new Error('Offline'))
        .mockResolvedValueOnce({
            status: 'ok',
            comment: { id: 501, author: account, ...draft },
        });
    const { user, body, submit } = await compose();
    await user.click(submit);
    expect(screen.getByRole('status')).toHaveTextContent('Could not post');
    expect(body).toHaveValue(draft.body);
    expect(screen.getByRole('heading')).toHaveTextContent('1 comment');

    await user.click(submit);
    expect(screen.getByRole('status')).toHaveTextContent('Comment posted.');
    expect(screen.getByText(draft.body)).toBeVisible();
});

test('sorts and filters the displayed comments while keeping the total and draft', async () => {
    const user = userEvent.setup();
    const second = { ...previous, id: 13, name: 'Vera', body: 'Where are you?' };
    render(
        <AccountContext value={accountStore(account)}>
            <DiscussionProvider>
                <Discussion id={9} comments={[previous, second]} />
            </DiscussionProvider>
        </AccountContext>,
    );
    const click = (name: string) => user.click(screen.getByRole('button', { name }));
    const choose = (name: string) => user.click(screen.getByRole('menuitemradio', { name }));
    await user.type(screen.getByLabelText('Comment'), 'Draft');
    await click('Sort by');
    await choose('Newest first Most recent comments first');
    expect(screen.getByText(second.body)).toAppearBefore(screen.getByText(previous.body));
    await click('Newest first');
    await choose('Top comments Most likes and replies first');
    expect(screen.getByText(previous.body)).toAppearBefore(screen.getByText(second.body));
    const like = screen.getByRole('button', { name: 'Like comment by Vera' });
    await user.click(like);
    expect(like).toHaveAttribute('aria-pressed', 'true');
    expect(like).toHaveTextContent('1');
    expect(screen.getByText(previous.body)).toAppearBefore(screen.getByText(second.body));
    await click('Sort by');
    await choose('Top comments Most likes and replies first');
    expect(screen.getByText(second.body)).toAppearBefore(screen.getByText(previous.body));
    await user.click(like);
    expect(like).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText(second.body)).toAppearBefore(screen.getByText(previous.body));
    await click('All comments');
    await choose('Multiple filters…');
    await user.type(screen.getByLabelText('Search by phrase'), 'WHERE');
    await user.click(screen.getByLabelText('Contains questions'));
    await click('Apply');
    expect(screen.getByRole('heading')).toHaveTextContent('2 comments');
    expect(screen.getByText(second.body)).toBeVisible();
    expect(screen.queryByText(previous.body)).toBeNull();
    await click('2 filters');
    await choose('With replies');
    expect(screen.getByText('No matching comments')).toBeVisible();
    await click('Clear filters');
    expect(screen.getByText(previous.body)).toBeVisible();
    expect(screen.getByLabelText('Comment')).toHaveValue('Draft');
    await click('All comments');
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'All comments' })).toHaveFocus();
});

test('filtering keeps a reply draft and a pending reply cannot be cancelled', async () => {
    const user = userEvent.setup();
    const request = Promise.withResolvers<Awaited<ReturnType<typeof publish>>>();
    vi.mocked(publish).mockReturnValueOnce(request.promise);
    render(
        <AccountContext value={accountStore(account)}>
            <DiscussionProvider>
                <Discussion id={9} compact comments={[previous]} />
            </DiscussionProvider>
        </AccountContext>,
    );
    const click = (name: string) => user.click(screen.getByRole('button', { name }));
    const choose = (name: string) => user.click(screen.getByRole('menuitemradio', { name }));
    await click('Reply');
    await user.type(screen.getByLabelText('Reply'), draft.body);
    await click('All comments');
    await choose('With replies');
    expect(screen.queryByRole('textbox', { name: 'Reply' })).toBeNull();
    await click('Clear filters');
    expect(screen.getByLabelText('Reply')).toHaveValue(draft.body);
    await click('Post reply');
    expect(screen.getByRole('status', { name: 'Posting reply' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    request.resolve({
        status: 'ok',
        comment: { ...draft, id: 501, author: account, parentKey: 'remote-12' },
    });
    expect(await screen.findByText(draft.body, { selector: 'p' })).toBeVisible();
    expect(screen.getByRole('heading')).toHaveTextContent('2 comments');
});

test('expired sessions trigger authentication without losing a draft', async () => {
    vi.mocked(publish).mockResolvedValueOnce({ status: 'unauthorized' });
    const { user, body, submit } = await compose();
    await user.click(submit);
    expect(openAuth).toHaveBeenCalledOnce();
    expect(body).toHaveValue(draft.body);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(body).toHaveValue('');
});

test('switching accounts hides personal activity and clears unsent drafts', async () => {
    const user = userEvent.setup();
    const view = (id: number) => (
        <AccountContext value={accountStore({ id, name: 'User' })}>
            <DiscussionProvider>
                <Discussion id={9} comments={[previous]} />
            </DiscussionProvider>
        </AccountContext>
    );
    const { rerender } = render(view(1));
    const like = () => screen.getByRole('button', { name: 'Like comment by Alice' });
    await user.click(like());
    await user.type(screen.getByLabelText('Comment'), 'Private');
    rerender(view(2));
    expect(like()).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByLabelText('Comment')).toHaveValue('');
    rerender(view(1));
    expect(like()).toHaveAttribute('aria-pressed', 'true');
});

test('a zero subscriber threshold includes known zeroes and excludes missing counts', async () => {
    const user = userEvent.setup();
    const known = { ...previous, id: 13, body: 'Known subscriber count', subscribers: 0 };
    render(
        <AccountContext value={accountStore(account)}>
            <DiscussionProvider>
                <Discussion id={9} comments={[previous, known]} />
            </DiscussionProvider>
        </AccountContext>,
    );

    await user.click(screen.getByRole('button', { name: 'All comments' }));
    await user.click(screen.getByRole('menuitemradio', { name: 'Minimum subscribers…' }));
    await user.type(screen.getByRole('spinbutton', { name: 'Minimum subscribers' }), '0');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(screen.getByText('Showing 1 of 2 threads')).toBeVisible();
    expect(screen.getByText(known.body)).toBeVisible();
    expect(screen.queryByText(previous.body)).toBeNull();
    expect(screen.getByRole('button', { name: 'Minimum subscribers' })).toHaveFocus();
});
