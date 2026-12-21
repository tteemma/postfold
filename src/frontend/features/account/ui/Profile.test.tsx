import { render } from '../../../../../tests/render';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { updateProfile } from '@/server/auth/actions';
import { thumbnail } from '../lib/thumbnail';
import { Profile } from './Profile';

vi.mock('@/server/auth/actions', () => ({ updateProfile: vi.fn(), logout: vi.fn() }));
vi.mock('../lib/thumbnail', () => ({ thumbnail: vi.fn() }));

afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetAllMocks();
});

const account = { id: 3, name: 'Nina', avatar: '/api/avatars/3/photo.webp' };

test('renaming leaves the avatar untouched and only an explicit removal sends remove', async () => {
    const user = userEvent.setup();
    vi.mocked(updateProfile).mockResolvedValueOnce({ error: 'Retry' }).mockResolvedValueOnce({ error: '' });
    const close = vi.fn();
    render(<Profile account={account} close={close} />);
    const save = screen.getByRole('button', { name: 'Save changes' });
    expect(save).toBeDisabled();
    await user.type(screen.getByLabelText('Name'), ' Smith');
    await user.click(save);
    expect(await screen.findByRole('alert')).toHaveTextContent('Retry');
    expect(close).not.toHaveBeenCalled();
    expect(Object.fromEntries(vi.mocked(updateProfile).mock.calls[0][0])).toEqual({
        accountId: '3',
        name: 'Nina Smith',
    });
    await user.click(screen.getByRole('button', { name: 'Remove photo' }));
    await user.click(save);
    expect(Object.fromEntries(vi.mocked(updateProfile).mock.calls[1][0])).toEqual({
        accountId: '3',
        name: 'Nina Smith',
        remove: 'yes',
    });
    expect(close).toHaveBeenCalledOnce();
});

function trackPreviews() {
    const create = vi.fn(() => 'blob:preview');
    const revoke = vi.fn();
    vi.stubGlobal(
        'URL',
        class extends URL {
            static createObjectURL = create;
            static revokeObjectURL = revoke;
        },
    );
    return { create, revoke };
}

test('removing a local preview releases its URL without revoking the saved avatar', async () => {
    const user = userEvent.setup();
    const { revoke } = trackPreviews();
    vi.mocked(thumbnail).mockResolvedValueOnce(new Blob());
    render(<Profile account={account} close={vi.fn()} />);
    await user.upload(screen.getByLabelText('Profile photo'), new File(['png'], 'photo.png', { type: 'image/png' }));
    expect(screen.getByAltText('')).toHaveAttribute('src', 'blob:preview');
    expect(revoke).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Remove photo' }));
    expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:preview');
});

test('closing the editor during decoding does not leave a preview URL allocated', async () => {
    const user = userEvent.setup();
    const pending = Promise.withResolvers<Blob>();
    vi.mocked(thumbnail).mockReturnValueOnce(pending.promise);
    const { create } = trackPreviews();
    const { unmount } = render(<Profile account={account} close={vi.fn()} />);
    await user.upload(screen.getByLabelText('Profile photo'), new File(['png'], 'photo.png', { type: 'image/png' }));
    expect(thumbnail).toHaveBeenCalledOnce();
    unmount();
    await act(async () => pending.resolve(new Blob()));
    expect(create).not.toHaveBeenCalled();
});
