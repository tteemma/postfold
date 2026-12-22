import { announce } from '@/frontend/shared/sync';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, useTransition, type SubmitEvent } from 'react';
import { logout, updateProfile } from '@/server/auth/actions';
import { MAX_PHOTO_BYTES, PHOTO_TYPES } from '../config/const';
import { thumbnail } from '../lib/thumbnail';
import type { PhotoChange, ProfileEditor, ProfileProps } from './types';

/** Ведёт черновик одного аккаунта и освобождает локальное превью при замене или закрытии. */
export function useProfile({ account, close }: ProfileProps): ProfileEditor {
    const t = useTranslations();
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
            setError(t('Profile.photoLimits'));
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
                setError(t('Profile.readFailed'));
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
                setError(t('Profile.saveFailed'));
            }
        });
    }

    function signOut() {
        start(async () => {
            try {
                await logout();
                announce('session');
                close();
            } catch {
                setError(t('Profile.logoutFailed'));
            }
        });
    }

    return { name, setName, preview, input, error, pending, canSave, changePhoto, removePhoto, submit, signOut };
}
