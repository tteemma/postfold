'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useAccount } from '@/frontend/entities/account';
import { Bookmark } from 'lucide-react';
import type { BookmarkAction, BookmarkButtonProps } from '../model/types';
import { useBookmarks } from '../model/useBookmarks';
import * as S from './BookmarkButton.styles';

/** Запускает отклик на нажатие только после успешной записи закладок. */
export function BookmarkButton({ post, onRemove }: BookmarkButtonProps) {
    const t = useTranslations();
    const account = useAccount((state) => state.account);
    const openAuth = useAccount((state) => state.openAuth);
    const ready = useBookmarks((state) => state.ready);
    const toggle = useBookmarks((state) => state.toggle);
    const [action, setAction] = useState<BookmarkAction>();
    const active = useBookmarks((state) => state.posts.some((p) => p.id === post.id));
    return (
        <S.Save
            variant='icon'
            data-action={action}
            aria-label={t('Bookmarks.saveLabel', { id: post.id })}
            title={!account ? t('Bookmarks.signIn') : active ? t('Bookmarks.remove') : t('Bookmarks.add')}
            aria-pressed={active}
            disabled={!!account && !ready}
            onAnimationEnd={() => setAction(undefined)}
            onClick={async () => {
                if (!account) return openAuth();
                if (!(await toggle(post, onRemove))) return;
                setAction(active ? 'remove' : 'save');
            }}
        >
            <Bookmark size={20} fill={active ? '#e11d36' : 'none'} stroke={active ? '#fff' : 'currentColor'} />
        </S.Save>
    );
}
