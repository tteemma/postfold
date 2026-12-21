'use client';
import { useTranslations } from 'next-intl';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/frontend/shared/ui';

import { DiscussionSkeleton } from './DiscussionSkeleton';

/** Повторяет загрузку в текущем маршруте, заменяя сообщение скелетоном на время перехода. */
export function DiscussionError() {
    const t = useTranslations();
    const router = useRouter();
    const [pending, start] = useTransition();
    if (pending) return <DiscussionSkeleton />;
    return (
        <div role='status'>
            <p>{t('Comments.error')}</p>
            <Button onClick={() => start(() => router.refresh())}>{t('Common.retry')}</Button>
        </div>
    );
}
