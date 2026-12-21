'use client';

import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { BookmarkButton } from '@/frontend/features/bookmark-post';
import { postUrl } from '@/frontend/shared/lib/routes';
import { NavigationLink } from '@/frontend/shared/ui';
import type { PostNavigationProps } from '../model/types';
import * as S from './PostNavigation.styles';

/** Переключает статьи в каталоге или возвращает из обсуждения к его статье. */
export function PostNavigation({ post, neighbors }: PostNavigationProps) {
    return (
        <S.Row aria-label='Post navigation'>
            {neighbors ? (
                <>
                    <NavigationLink href='/'>
                        <ArrowLeft size={18} /> All posts
                    </NavigationLink>
                    <div>
                        {neighbors.previous && (
                            <NavigationLink
                                href={postUrl(neighbors.previous)}
                                rel='prev'
                                prefetch={false}
                                aria-label='Previous post'
                            >
                                <ChevronLeft size={18} />
                                Previous
                            </NavigationLink>
                        )}
                        {neighbors.next && (
                            <NavigationLink
                                href={postUrl(neighbors.next)}
                                rel='next'
                                prefetch={false}
                                aria-label='Next post'
                            >
                                Next
                                <ChevronRight size={18} />
                            </NavigationLink>
                        )}
                    </div>
                </>
            ) : (
                <>
                    <NavigationLink href={postUrl(post.id)}>
                        <ArrowLeft size={18} />
                        Back to post
                    </NavigationLink>
                    <BookmarkButton post={post} labelled />
                </>
            )}
        </S.Row>
    );
}
