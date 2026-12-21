'use client';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/frontend/shared/ui';

import { DiscussionSkeleton } from './DiscussionSkeleton';

/** Повторяет загрузку в текущем маршруте, заменяя сообщение скелетоном на время перехода. */
export function DiscussionError() {
    const router = useRouter();
    const [pending, start] = useTransition();
    if (pending) return <DiscussionSkeleton />;
    return (
        <div role='status'>
            <p>Couldn’t load comments.</p>
            <Button onClick={() => start(() => router.refresh())}>Try again</Button>
        </div>
    );
}
