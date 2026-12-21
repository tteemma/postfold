'use client';

import { useEffect, useRef } from 'react';
import { Plus, Bookmark, Infinity as InfinityIcon } from 'lucide-react';
import { BookmarkButton, useBookmarks } from '@/frontend/features/bookmark-post';
import { PostCard } from '@/frontend/entities/post';
import { Button, ButtonLink, EmptyState } from '@/frontend/shared/ui';
import type { PostFeedProps } from '../model/types';
import { ViewSwitch } from './ViewSwitch';
import { useFeedMotion } from './useFeedMotion';
import { PendingCards } from './FeedSkeleton';
import { useFeed } from '../model/useFeed';
import * as S from './PostFeed.styles';

/** Общая лента выделяет первый пост, а закладки показывают все карточки в одной группе. */
export function PostFeed({ initial, saved }: PostFeedProps) {
    const { page, ready, pending, error, more, infinite, canObserve, toggleInfinite, view, changeView } =
        useFeed(initial);
    const savedPosts = useBookmarks((state) => (saved ? state.posts : null));
    const bookmarksReady = useBookmarks((state) => !saved || state.ready);
    const [lead, ...rest] = page.posts;
    const posts = savedPosts ?? rest;
    const heading = useRef<HTMLHeadingElement>(null);
    const { root, cards, capture } = useFeedMotion(view, posts.length, saved);
    const loading = pending || (saved && !bookmarksReady);
    const Title = saved || !lead ? 'h1' : 'h2';

    const marker = useRef<HTMLDivElement>(null);
    const showEnd = !saved && page.more && !pending;
    const observe = showEnd && infinite && !error;
    useEffect(() => {
        if (!observe || !marker.current) return;
        let active = true;
        const observer = new IntersectionObserver(
            (entries) => {
                if (!active || !entries.some((entry) => entry.isIntersecting)) return;
                stop();
                more();
            },
            { rootMargin: '0px 0px 600px 0px' },
        );
        function stop() {
            active = false;
            observer.disconnect();
        }
        observer.observe(marker.current);
        return stop;
    }, [observe, more]);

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
                    {saved ? 'Saved posts' : 'More posts'}
                </Title>
                {!saved && (
                    <S.Infinite
                        variant='plain'
                        aria-label='Infinite scroll'
                        aria-pressed={infinite}
                        disabled={!canObserve}
                        title={infinite ? 'Disable infinite scroll and use Show More' : 'Enable infinite scroll'}
                        onClick={toggleInfinite}
                    >
                        <InfinityIcon size={21} />
                        <span>Infinite scroll</span>
                    </S.Infinite>
                )}
                <ViewSwitch
                    view={view}
                    onChange={(next) => {
                        if (view !== next) {
                            capture();
                            changeView(next);
                        }
                    }}
                />
            </S.Toolbar>
            {saved && bookmarksReady && !posts.length && (
                <EmptyState>
                    <Bookmark size={36} />
                    <h2>No saved posts yet</h2>
                    <p>Select the bookmark on any post to keep it here.</p>
                    <ButtonLink href='/'>Browse posts</ButtonLink>
                </EmptyState>
            )}
            <S.Cards data-view={view} ref={cards}>
                {posts.map((post, index) => (
                    <PostCard
                        key={post.id}
                        post={post}
                        view={view}
                        eager={saved && index === 0}
                        action={<BookmarkButton post={post} onRemove={saved ? () => onRemoved(index) : undefined} />}
                    />
                ))}
                {loading && <PendingCards view={view} />}
            </S.Cards>
            {loading && (
                <S.Pending role='status' aria-label={saved ? 'Loading saved posts' : 'Loading more posts'}>
                    {saved ? 'Loading saved posts' : 'Loading more posts'}
                </S.Pending>
            )}
            {observe && <S.Marker ref={marker} aria-hidden='true' />}
            {showEnd && !observe && (
                <S.Footer>
                    {error && <div role='status'>{error}</div>}
                    <Button disabled={!ready} onClick={more}>
                        Show More
                        <Plus size={18} />
                    </Button>
                </S.Footer>
            )}
        </div>
    );
}
