'use client';

import { useLayoutEffect, useRef } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { Cover, rememberFeedDepth } from '@/frontend/entities/post';
import { BookmarkButton } from '@/frontend/features/bookmark-post';
import { postUrl } from '@/frontend/shared/lib/routes';
import { NavigationLink } from '@/frontend/shared/ui';
import type { PostNavigationProps, PostSwitcherProps } from '../model/types';
import * as S from './PostNavigation.styles';

export function PostNavigation({ post }: PostNavigationProps) {
    return (
        <S.Row aria-label='Return navigation'>
            {post ? (
                <>
                    <NavigationLink href={postUrl(post.id)}>
                        <ArrowLeft size={18} />
                        Back to post
                    </NavigationLink>
                    <BookmarkButton post={post} labelled />
                </>
            ) : (
                <NavigationLink href='/'>
                    <ArrowLeft size={18} /> All posts
                </NavigationLink>
            )}
        </S.Row>
    );
}

// При смене сегмента Next монтирует новую статью. Сохраняем высоту стрелок в окне.
let target: { id: number; top: number } | undefined;

export function PostSwitcher({ id, neighbors, position }: PostSwitcherProps) {
    const frame = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        if (position) rememberFeedDepth(position);
        if (frame.current && target?.id === id) {
            window.scrollBy(0, frame.current.getBoundingClientRect().top - target.top);
        }
        target = undefined;
    }, [id, position]);

    function arrow(destination: number | null, previous: boolean) {
        if (!destination) return null;
        const Icon = previous ? ChevronLeft : ChevronRight;
        return (
            <NavigationLink
                href={postUrl(destination)}
                rel={previous ? 'prev' : 'next'}
                aria-label={previous ? 'Previous post' : 'Next post'}
                prefetch={false}
                scroll={false}
                onNavigate={() => {
                    if (frame.current) target = { id: destination, top: frame.current.getBoundingClientRect().top };
                }}
            >
                <Icon size={32} strokeWidth={2} />
            </NavigationLink>
        );
    }

    return (
        <S.Frame ref={frame}>
            <Cover id={id} variant='reader' />
            <nav aria-label='Post navigation'>
                {arrow(neighbors.previous, true)}
                {arrow(neighbors.next, false)}
            </nav>
        </S.Frame>
    );
}
