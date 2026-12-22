'use client';

import { useTranslations } from 'next-intl';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { Cover } from '@/frontend/entities/post';
import { BookmarkButton, useBookmarks } from '@/frontend/features/bookmark-post';
import { FEED_URL, SAVED_URL } from '@/frontend/shared/config/const';
import { postUrl } from '@/frontend/shared/lib/routes';
import { NavigationLink } from '@/frontend/shared/ui';
import type { PostNavigationProps, PostSwitcherProps } from '../model/types';
import { usePostPosition } from '../model/usePostPosition';
import * as S from './PostNavigation.styles';

/** Ссылка на статью из обсуждения или на ленту из статьи. */
export function PostNavigation({ post, saved }: PostNavigationProps) {
    const t = useTranslations();
    return (
        <S.Row aria-label={t('Post.backNavigation')}>
            {post ? (
                <>
                    <NavigationLink href={postUrl(post.id, saved)}>
                        <ArrowLeft size={18} />
                        {t('Post.back')}
                    </NavigationLink>
                    <BookmarkButton post={post} />
                </>
            ) : (
                <NavigationLink href={saved ? SAVED_URL : FEED_URL}>
                    <ArrowLeft size={18} /> {t(saved ? 'Header.saved' : 'Header.feed')}
                </NavigationLink>
            )}
        </S.Row>
    );
}

/** Сохраняет положение обложки при переходе к соседней статье. */
export function PostSwitcher({ id, neighbors, position, saved }: PostSwitcherProps) {
    const t = useTranslations();
    const { frame, rememberPosition } = usePostPosition(id, saved ? undefined : position);
    const savedPosts = useBookmarks((state) => (saved ? state.posts : null));
    const index = savedPosts?.findIndex((post) => post.id === id) ?? -1;

    function arrow(direction: 'previous' | 'next') {
        const previous = direction === 'previous';
        if (saved && index < 0) return null;
        const destination = saved ? savedPosts?.[index + (previous ? -1 : 1)]?.id : neighbors[direction];
        if (!destination) return null;
        const Icon = previous ? ChevronLeft : ChevronRight;
        return (
            <NavigationLink
                href={postUrl(destination, saved)}
                rel={previous ? 'prev' : 'next'}
                aria-label={previous ? t('Post.previous') : t('Post.next')}
                prefetch={false}
                scroll={false}
                onNavigate={() => rememberPosition(destination)}
            >
                <Icon size={32} strokeWidth={2} />
            </NavigationLink>
        );
    }

    return (
        <S.Frame ref={frame}>
            <Cover id={id} variant='reader' />
            <nav aria-label={t('Post.navigation')}>
                {arrow('previous')}
                {arrow('next')}
            </nav>
        </S.Frame>
    );
}
