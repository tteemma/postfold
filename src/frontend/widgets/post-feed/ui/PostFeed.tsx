'use client';
import { useRef } from 'react';
import styled from '@emotion/styled';
import { Plus, Bookmark } from 'lucide-react';
import type { PostPage } from '@/shared/contracts';
import { BookmarkButton, useBookmarks } from '@/frontend/features/bookmark-post';
import { PostCard } from '@/frontend/entities/post';
import { Button, ButtonLink, EmptyState } from '@/frontend/shared/ui';
import { ViewSwitch } from './view-switch';
import { useFeedMotion } from './use-feed-motion';
import { Toolbar, Cards, Pending, PendingCards } from './feed-skeleton';
import { useFeed } from '../model';

const Footer = styled.div`
    margin: 36px auto 0;
    color: var(--muted);
    text-align: center;
    overflow-anchor: none;
    button {
        margin: 18px auto 0;
    }
`;

export function PostFeed({ initial, saved }: { initial: PostPage; saved: boolean }) {
    const { page, ready, pending, error, more, view, changeView } = useFeed(initial);
    const bookmarks = useBookmarks();
    const [lead, ...rest] = page.posts;
    const posts = saved ? bookmarks.posts : rest;
    const heading = useRef<HTMLHeadingElement>(null);
    const { root, cards, capture } = useFeedMotion(view, posts.length, saved);
    const loading = pending || (saved && !bookmarks.ready);
    const Title = saved || !lead ? 'h1' : 'h2';

    function onRemoved(index: number) {
        capture();
        const buttons = cards.current?.querySelectorAll('button');
        const target = buttons?.[index + 1] ?? buttons?.[index - 1] ?? heading.current;
        target?.focus({ preventScroll: true });
    }
    return (
        <div data-stream='feed' ref={root} className={saved ? 'saved-feed' : 'feed'}>
            {!saved && lead && <PostCard post={lead} view='featured' action={<BookmarkButton post={lead} />} />}
            <Toolbar data-toolbar=''>
                <Title ref={heading} tabIndex={-1}>
                    {saved ? 'Saved posts' : 'More posts'}
                </Title>
                <ViewSwitch
                    view={view}
                    onChange={(next) => {
                        if (view !== next) {
                            capture();
                            changeView(next);
                        }
                    }}
                />
            </Toolbar>
            {saved && bookmarks.ready && !posts.length && (
                <EmptyState>
                    <Bookmark size={36} />
                    <h2>No saved posts yet</h2>
                    <p>Select the bookmark on any post to keep it here.</p>
                    <ButtonLink href='/'>Browse posts</ButtonLink>
                </EmptyState>
            )}
            <Cards data-view={view} ref={cards}>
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
            </Cards>
            {loading && (
                <Pending role='status' aria-label={saved ? 'Loading saved posts' : 'Loading more posts'}>
                    {saved ? 'Loading saved posts' : 'Loading more posts'}
                </Pending>
            )}
            {!saved && (
                <Footer>
                    <div role='status'>
                        {error || (page.posts.length > initial.posts.length ? page.posts.length + ' posts loaded' : '')}
                    </div>
                    {page.more && !pending && (
                        <Button disabled={!ready} onClick={more}>
                            Show More
                            <Plus size={18} />
                        </Button>
                    )}
                </Footer>
            )}
        </div>
    );
}
