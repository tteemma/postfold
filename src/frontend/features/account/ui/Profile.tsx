import { useEffect, useRef, useState, useTransition } from 'react';
import styled from '@emotion/styled';
import { X } from 'lucide-react';
import { logout, updateProfile } from '@/server/auth/actions';
import type { Account } from '@/shared/contracts';
import { Avatar } from '@/frontend/entities/account';
import { Button, Skeleton, TextField } from '@/frontend/shared/ui';

const Photo = styled.div`
    display: flex;
    gap: 18px;
    align-items: center;
    > div:first-of-type {
        display: grid;
        place-items: center;
        width: 80px;
        height: 80px;
        flex: none;
        border-radius: 50%;
        background: var(--ink);
        color: var(--paper);
        font-size: 30px;
        font-weight: 650;
    }
    button {
        font-size: 14px;
        font-weight: 600;
        min-height: 34px;
    }
    button:hover {
        text-decoration: underline;
    }
    button + button {
        color: var(--muted);
    }
`;

async function thumbnail(file: File) {
    const photo = await createImageBitmap(file);
    try {
        const side = Math.min(photo.width, photo.height);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 256;
        canvas
            .getContext('2d')!
            .drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 0, 0, 256, 256);
        return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject())));
    } finally {
        photo.close();
    }
}

export function Profile({ account, close }: { account: Account; close: () => void }) {
    const [name, setName] = useState(account.name);
    const [photo, setPhoto] = useState<Blob | null | undefined>(undefined);
    const [preview, setPreview] = useState(account.avatar);
    useEffect(
        () => () => {
            if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview);
        },
        [preview],
    );
    const input = useRef<HTMLInputElement>(null);
    const [error, setError] = useState('');
    const [pending, start] = useTransition();
    function change(file: File) {
        setError('');
        if (file.size > 10 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
            setError('Choose a JPG, PNG or WebP up to 10 MB.');
            return;
        }
        start(async () => {
            try {
                const blob = await thumbnail(file);
                setPhoto(blob);
                setPreview(URL.createObjectURL(blob));
            } catch {
                setError('Couldn’t read this photo. Choose another image.');
            }
        });
    }
    return (
        <form
            method='post'
            aria-busy={pending}
            onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                data.set('accountId', String(account.id));
                if (photo) data.set('avatar', photo, 'avatar.png');
                if (photo === null) data.set('remove', 'yes');
                setError('');
                start(async () => {
                    try {
                        const result = await updateProfile(data);
                        if (result.error) setError(result.error);
                        else close();
                    } catch {
                        setError('Couldn’t save changes. Try again.');
                    }
                });
            }}
        >
            <h2 id='account-title'>Edit profile</h2>
            <Button variant='icon' aria-label='Close' onClick={close}>
                <X size={20} />
            </Button>
            <Photo>
                <div>
                    <Avatar size={80} account={{ name, avatar: preview }} />
                </div>
                <div>
                    <input
                        ref={input}
                        type='file'
                        hidden
                        accept='image/jpeg,image/png,image/webp'
                        aria-label='Profile photo'
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (file) change(file);
                        }}
                    />
                    <Button variant='plain' disabled={pending} onClick={() => input.current?.click()}>
                        {preview ? 'Change photo' : 'Upload photo'}
                    </Button>
                    {preview && (
                        <Button
                            variant='plain'
                            disabled={pending}
                            onClick={() => {
                                setPhoto(null);
                                setPreview(undefined);
                                setError('');
                            }}
                        >
                            Remove photo
                        </Button>
                    )}
                    <small>JPG, PNG or WebP · 10 MB</small>
                </div>
            </Photo>
            <TextField
                label='Name'
                name='name'
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={60}
                readOnly={pending}
            />
            {error && <p role='alert'>{error}</p>}
            <Button
                type='submit'
                disabled={pending || !name.trim() || (name.trim() === account.name && photo === undefined)}
                aria-label='Save changes'
            >
                {pending ? <Skeleton width='100px' height='16px' /> : 'Save changes'}
            </Button>
            <Button
                variant='plain'
                disabled={pending}
                onClick={() =>
                    start(async () => {
                        try {
                            await logout();
                            close();
                        } catch {
                            setError('Couldn’t sign out. Try again.');
                        }
                    })
                }
            >
                Sign out
            </Button>
        </form>
    );
}
