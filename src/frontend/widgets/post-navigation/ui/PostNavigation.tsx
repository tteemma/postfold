'use client';

import { useTranslations } from 'next-intl';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { Cover } from '@/frontend/entities/post';
import { BookmarkButton } from '@/frontend/features/bookmark-post';
import { FEED_URL } from '@/frontend/shared/config/const';
import { postUrl } from '@/frontend/shared/lib/routes';
import { NavigationLink } from '@/frontend/shared/ui';
import type { PostNavigationProps, PostSwitcherProps } from '../model/types';
import { usePostPosition } from '../model/usePostPosition';
import * as S from './PostNavigation.styles';

/** Ссылка на статью из обсуждения или на ленту из статьи. */
export function PostNavigation({ post }: PostNavigationProps) {
    const t = useTranslations();
    return (
        <S.Row aria-label={t('Post.backNavigation')}>
            {post ? (
                <>
                    <NavigationLink href={postUrl(post.id)}>
                        <ArrowLeft size={18} />
                        {t('Post.back')}
                    </NavigationLink>
                    <BookmarkButton post={post} labelled />
                </>
            ) : (
                <NavigationLink href={FEED_URL}>
                    <ArrowLeft size={18} /> {t('Header.feed')}
                </NavigationLink>
            )}
        </S.Row>
    );
}

/** Сохраняет положение обложки при переходе к соседней статье. */
export function PostSwitcher({ id, neighbors, position }: PostSwitcherProps) {
    const t = useTranslations();
    const { frame, rememberPosition } = usePostPosition(id, position);

    function arrow(direction: 'previous' | 'next') {
        const destination = neighbors[direction];
        const previous = direction === 'previous';
        if (!destination) return null;
        const Icon = previous ? ChevronLeft : ChevronRight;
        return (
            <NavigationLink
                href={postUrl(destination)}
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
