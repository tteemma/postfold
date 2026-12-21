import { useTranslations } from 'next-intl';
import { Button } from '@/frontend/shared/ui';
import type { BookmarkNoticeProps } from '../model/types';
import * as S from './BookmarkNotice.styles';

/** Позволяет закрыть сообщение о сбое хранилища с любого экрана. */
export function BookmarkNotice({ message, dismiss }: BookmarkNoticeProps) {
    const t = useTranslations();
    return (
        <S.Alert role='alert'>
            {message}
            <Button variant='plain' onClick={dismiss}>
                {t('Bookmarks.dismiss')}
            </Button>
        </S.Alert>
    );
}
