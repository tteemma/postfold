'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Plus, Bookmark, Infinity as InfinityIcon } from 'lucide-react';
import { BookmarkButton, useBookmarks } from '@/frontend/features/bookmark-post';
import { useAccount } from '@/frontend/entities/account';
import { PostCard } from '@/frontend/entities/post';
import { FEED_URL } from '@/frontend/shared/config/const';
import { Button, ButtonLink, EmptyState } from '@/frontend/shared/ui';
import type { PostFeedProps, View } from '../model/types';
import { ViewSwitch } from './ViewSwitch';
import { useFeedMotion } from './useFeedMotion';
import { PendingCards } from './FeedSkeleton';
import { useFeed } from '../model/useFeed';
import { useInfiniteScroll } from '../model/useInfiniteScroll';
import * as S from './PostFeed.styles';

/** Общая лента выделяет первый пост, а закладки показывают все карточки в одной группе. */
export function PostFeed({ initial, saved }: PostFeedProps) {
    const t = useTranslations();
    const account = useAccount((state) => state.account);
    const openAuth = useAccount((state) => state.openAuth);
    const { page, ready, pending, error, more, infinite, canObserve, toggleInfinite, view, changeView } =
        useFeed(initial);
    const savedPosts = useBookmarks((state) => (saved ? state.posts : null));
    const bookmarksReady = useBookmarks((state) => !saved || state.ready);
    const [lead, ...rest] = page.posts;
    const posts = savedPosts ?? rest;
    const heading = useRef<HTMLHeadingElement>(null);
    const { root, cards, capture } = useFeedMotion(view, posts.length, saved);
    const loading = pending || (saved && !bookmarksReady);
    const loadingLabel = saved ? t('Feed.loadingSaved') : t('Feed.loadingMore');
    const Title = saved || !lead ? 'h1' : 'h2';

    const showEnd = !saved && page.more && !pending;
    const observe = showEnd && infinite && !error;
    const marker = useInfiniteScroll(observe, more);

    function onViewChange(next: View) {
        if (view === next) return;
        capture();
        changeView(next);
    }

    function onRemoved(index: number) {
        // Соседнюю кнопку можно найти до удаления, пока карточки ещё на старых местах.
        capture();
        const buttons = cards.current?.querySelectorAll('button');
        const target = buttons?.[index + 1] ?? buttons?.[index - 1] ?? heading.current;
        target?.focus({ preventScroll: true });
    }
    return (
        <div data-stream='feed' ref={root} className={saved ? 'saved-feed' : 'feed'}>
            {!saved && lead && <PostCard post={lead} view='featured' action={<BookmarkButton post={lead} />} />}
            <S.Toolbar data-toolbar=''>
                <Title ref={heading} tabIndex={-1}>
                    {saved ? t('Feed.saved') : t('Feed.more')}
                </Title>
                {!saved && (
                    <S.Infinite
                        variant='plain'
                        aria-label={t('Feed.infinite')}
                        aria-pressed={infinite}
                        disabled={!canObserve}
                        title={infinite ? t('Feed.disableInfinite') : t('Feed.enableInfinite')}
                        onClick={toggleInfinite}
                    >
                        <InfinityIcon size={21} />
                        <span>{t('Feed.infinite')}</span>
                    </S.Infinite>
                )}
                <ViewSwitch view={view} onChange={onViewChange} />
            </S.Toolbar>
            {saved && bookmarksReady && !posts.length && (
                <EmptyState>
                    <Bookmark size={36} />
                    <h2>{t('Feed.empty')}</h2>
                    <p>{t(account ? 'Feed.emptyHint' : 'Bookmarks.signIn')}</p>
                    {account ? (
                        <ButtonLink href={FEED_URL}>{t('Common.browse')}</ButtonLink>
                    ) : (
                        <Button onClick={openAuth}>{t('Account.signIn')}</Button>
                    )}
                </EmptyState>
            )}
            <S.Cards data-view={view} ref={cards}>
                {posts.map((post, index) => (
                    <PostCard
                        key={post.id}
                        post={post}
                        view={view}
                        saved={saved}
                        eager={saved && index === 0}
                        action={<BookmarkButton post={post} onRemove={saved ? () => onRemoved(index) : undefined} />}
                    />
                ))}
                {loading && <PendingCards view={view} />}
            </S.Cards>
            {loading && (
                <S.Pending role='status' aria-label={loadingLabel}>
                    {loadingLabel}
                </S.Pending>
            )}
            {observe && <S.Marker ref={marker} aria-hidden='true' />}
            {showEnd && !observe && (
                <S.Footer>
                    {error && <div role='status'>{error}</div>}
                    <Button disabled={!ready} onClick={more}>
                        {t('Feed.showMore')}
                        <Plus size={18} />
                    </Button>
                </S.Footer>
            )}
        </div>
    );
}
