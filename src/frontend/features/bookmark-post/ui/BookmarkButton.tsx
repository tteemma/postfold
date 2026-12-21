'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Bookmark } from 'lucide-react';
import type { BookmarkAction, BookmarkButtonProps } from '../model/types';
import { useBookmarks } from '../model/useBookmarks';
import * as S from './BookmarkButton.styles';

/** Запускает отклик на нажатие только после успешной записи закладок. */
export function BookmarkButton({ post, labelled = false, onRemove }: BookmarkButtonProps) {
    const t = useTranslations();
    const ready = useBookmarks((state) => state.ready);
    const toggle = useBookmarks((state) => state.toggle);
    const [action, setAction] = useState<BookmarkAction>();
    const active = useBookmarks((state) => state.posts.some((p) => p.id === post.id));
    return (
        <S.Save
            variant={labelled ? 'plain' : 'icon'}
            data-action={action}
            data-label={labelled || undefined}
            aria-label={t('Bookmarks.saveLabel', { id: post.id })}
            title={active ? t('Bookmarks.remove') : t('Bookmarks.add')}
            aria-pressed={active}
            disabled={!ready}
            onAnimationEnd={() => setAction(undefined)}
            onClick={() => {
                if (!toggle(post)) return;
                setAction(active ? 'remove' : 'save');
                if (active) onRemove?.();
            }}
        >
            <Bookmark
                size={labelled ? 18 : 20}
                fill={active ? '#e11d36' : 'none'}
                stroke={active ? '#fff' : 'currentColor'}
            />
            {labelled && (active ? t('Bookmarks.saved') : t('Bookmarks.save'))}
        </S.Save>
    );
}
