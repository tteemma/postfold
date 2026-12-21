'use client';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Skeleton, Button, useDestination } from '@/frontend/shared/ui';
import { DiscussionSkeleton } from '@/frontend/widgets/discussion';
import { parsePostSlug } from '@/frontend/shared/lib/routes';
import type { ArticleSectionProps } from '../model/types';
import * as S from './PostPage.styles';

function usePendingPost() {
    const href = useDestination();
    return href ? parsePostSlug(href.slice(1)) : null;
}

/** Сохраняет геометрию статьи и доступ к стрелкам во время перехода. */
export function ArticleBody({ children }: ArticleSectionProps) {
    const route = usePendingPost();
    const pending = !!route && !route.comments;
    return (
        <S.Content aria-busy={pending}>
            {pending && <span role='status' aria-label='Loading post' />}
            {children}
        </S.Content>
    );
}

/** Повторяет серверное чтение на текущем адресе. */
export function ArticleRetry() {
    const router = useRouter();
    const [pending, start] = useTransition();
    return pending ? (
        <div role='status' aria-label='Loading post'>
            <Skeleton width='240px' height='42px' />
        </div>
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
