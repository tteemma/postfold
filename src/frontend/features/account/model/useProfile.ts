import { useEffect, useRef, useState, useTransition, type SubmitEvent } from 'react';
import { logout, updateProfile } from '@/server/auth/actions';
import { thumbnail } from '../lib/thumbnail';
import type { PhotoChange, ProfileEditor, ProfileProps } from './types';

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

/** Ведёт черновик одного аккаунта и освобождает локальное превью при замене или закрытии. */
export function useProfile({ account, close }: ProfileProps): ProfileEditor {
    const [name, setName] = useState(account.name);
    const [photo, setPhoto] = useState<PhotoChange>(undefined);
    const [preview, setPreview] = useState(account.avatar);
    const input = useRef<HTMLInputElement>(null);
    const [error, setError] = useState('');
    const [pending, start] = useTransition();
    const canSave = !pending && !!name.trim() && (name.trim() !== account.name || photo !== undefined);

    useEffect(
        () => () => {
            if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview);
        },
        [preview],
    );

    function changePhoto(file: File) {
        setError('');
        if (file.size > MAX_PHOTO_BYTES || !PHOTO_TYPES.includes(file.type)) {
            setError('Choose a JPG, PNG or WebP up to 10 MB.');
            return;
        }
        start(async () => {
            try {
                const blob = await thumbnail(file);
                // После размонтирования формы некому освободить новый URL.
                if (!input.current) return;
                setPhoto(blob);
                setPreview(URL.createObjectURL(blob));
            } catch {
                setError('Couldn’t read this photo. Choose another image.');
            }
        });
    }

    function removePhoto() {
        setPhoto(null);
        setPreview(undefined);
        setError('');
    }

    function submit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        form.set('accountId', String(account.id));
        if (photo) form.set('avatar', photo, 'avatar.png');
        if (photo === null) form.set('remove', 'yes');
        setError('');
        start(async () => {
            try {
                const result = await updateProfile(form);
                if (result.error) setError(result.error);
                else close();
            } catch {
                setError('Couldn’t save changes. Try again.');
            }
        });
    }

    function signOut() {
        start(async () => {
            try {
                await logout();
                close();
            } catch {
                setError('Couldn’t sign out. Try again.');
            }
        });
    }

    return { name, setName, preview, input, error, pending, canSave, changePhoto, removePhoto, submit, signOut };
}
