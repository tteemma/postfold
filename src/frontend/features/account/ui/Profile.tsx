import { X } from 'lucide-react';
import { Avatar } from '@/frontend/entities/account';
import { Button, Skeleton, TextField } from '@/frontend/shared/ui';
import type { ProfileProps } from '../model/types';
import { useProfile } from '../model/useProfile';
import * as S from './Profile.styles';

/** Показывает изменения имени и фотографии до сохранения в профиле. */
export function Profile(props: ProfileProps) {
    const { name, setName, preview, input, error, pending, canSave, changePhoto, removePhoto, submit, signOut } =
        useProfile(props);
    return (
        <form method='post' aria-busy={pending} onSubmit={submit}>
            <h2 id='account-title'>Edit profile</h2>
            <Button variant='icon' aria-label='Close' onClick={props.close}>
                <X size={20} />
            </Button>
            <S.Photo>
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
                            if (file) changePhoto(file);
                        }}
                    />
                    <Button variant='plain' disabled={pending} onClick={() => input.current?.click()}>
                        {preview ? 'Change photo' : 'Upload photo'}
                    </Button>
                    {preview && (
                        <Button variant='plain' disabled={pending} onClick={removePhoto}>
                            Remove photo
                        </Button>
                    )}
                    <small>JPG, PNG or WebP · 10 MB</small>
                </div>
            </S.Photo>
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
            <Button type='submit' disabled={!canSave} aria-label='Save changes'>
                {pending ? <Skeleton width='100px' height='16px' /> : 'Save changes'}
            </Button>
            <Button variant='plain' disabled={pending} onClick={signOut}>
                Sign out
            </Button>
        </form>
    );
}
