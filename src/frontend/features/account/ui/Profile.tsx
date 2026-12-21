import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import { Avatar } from '@/frontend/entities/account';
import { Button, Skeleton, TextField } from '@/frontend/shared/ui';
import { PHOTO_TYPES } from '../config/const';
import type { ProfileProps } from '../model/types';
import { useProfile } from '../model/useProfile';
import * as S from './Profile.styles';

/** Показывает изменения имени и фотографии до сохранения в профиле. */
export function Profile(props: ProfileProps) {
    const t = useTranslations();
    const { name, setName, preview, input, error, pending, canSave, changePhoto, removePhoto, submit, signOut } =
        useProfile(props);
    return (
        <form method='post' aria-busy={pending} onSubmit={submit}>
            <h2 id='account-title'>{t('Profile.edit')}</h2>
            <Button variant='icon' data-close aria-label={t('Common.close')} onClick={props.close}>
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
                        accept={PHOTO_TYPES.join(',')}
                        aria-label={t('Profile.photo')}
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (file) changePhoto(file);
                        }}
                    />
                    <Button variant='plain' disabled={pending} onClick={() => input.current?.click()}>
                        {preview ? t('Profile.changePhoto') : t('Profile.uploadPhoto')}
                    </Button>
                    {preview && (
                        <Button variant='plain' disabled={pending} onClick={removePhoto}>
                            {t('Profile.removePhoto')}
                        </Button>
                    )}
                    <small>{t('Profile.formats')}</small>
                </div>
            </S.Photo>
            <TextField
                label={t('Account.name')}
                name='name'
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={60}
                readOnly={pending}
            />
            {error && <p role='alert'>{error}</p>}
            <Button type='submit' disabled={!canSave} aria-label={t('Profile.save')}>
                {pending ? <Skeleton width='100px' height='16px' /> : t('Profile.save')}
            </Button>
            <Button variant='plain' disabled={pending} onClick={signOut}>
                {t('Profile.signOut')}
            </Button>
        </form>
    );
}
