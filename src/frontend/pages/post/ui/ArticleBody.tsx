'use client';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Skeleton, Button, useDestination } from '@/frontend/shared/ui';
import { CoverSkeleton } from '@/frontend/entities/post';
import { DiscussionSkeleton } from '@/frontend/widgets/discussion';
import { parsePostSlug } from '@/frontend/shared/lib/routes';
import type { ArticleSectionProps } from '../model/types';
import * as S from './PostPage.styles';

function usePendingPost() {
    const href = useDestination();
    return href ? parsePostSlug(href.slice(1)) : null;
}

function ArticleSkeleton() {
    return (
        <S.Placeholder role='status' aria-label='Loading post'>
            <Skeleton width='88%' height='clamp(30px,3.6vw,46px)' />
            <div>
                <Skeleton width='165px' height='20px' />
                <Skeleton width='100px' height='42px' radius='30px' />
            </div>
            <CoverSkeleton variant='reader' />
            <Skeleton height='20px' />
            <Skeleton width='78%' height='20px' />
        </S.Placeholder>
    );
}

/** Подменяет статью скелетоном только при переходе к другой статье. */
export function ArticleBody({ children }: ArticleSectionProps) {
    const route = usePendingPost();
    return (
        <>
            {route && !route.comments && <ArticleSkeleton />}
            <div hidden={!!route && !route.comments}>{children}</div>
        </>
    );
}

/** Повторяет серверное чтение на текущем адресе. */
export function ArticleRetry() {
    const router = useRouter();
    const [pending, start] = useTransition();
    return pending ? (
        <ArticleSkeleton />
    ) : (
        <div role='alert'>
            Couldn’t load this post. <Button onClick={() => start(() => router.refresh())}>Try again</Button>
        </div>
    );
}
/** Скрывает ветки и при переходе к статье, и при открытии отдельного обсуждения. */
export function BelowPost({ children }: ArticleSectionProps) {
    const route = usePendingPost();
    return (
        <S.Thread>
            {route && <DiscussionSkeleton />}
            <div hidden={!!route}>{children}</div>
        </S.Thread>
    );
}
