'use client';
import { useTranslations } from 'next-intl';
import { useDestination, Skeleton } from '@/frontend/shared/ui';
import { postUrl } from '@/frontend/shared/lib/routes';
import { DiscussionSkeleton } from '@/frontend/widgets/discussion';
import type { CommentBodyProps } from '../model/types';

/** При возврате к статье скрывает обсуждение, не размонтируя его. */
export function CommentBody({ id, children, saved }: CommentBodyProps) {
    const t = useTranslations();
    const pending = useDestination() === postUrl(id, saved);
    return (
        <>
            {pending && (
                <div role='status' aria-label={t('Post.loading')}>
                    <Skeleton height='22px' width='95%' />
                    <Skeleton height='22px' width='68%' />
                    <DiscussionSkeleton />
                </div>
            )}
            <div hidden={pending}>{children}</div>
        </>
    );
}
