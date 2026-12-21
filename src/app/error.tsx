'use client';

import type { ErrorPageProps } from './error.types';
import { Button, EmptyState } from '@/frontend/shared/ui';
import { CloudOff } from 'lucide-react';

/** Предлагает повторить загрузку без вывода подробностей серверной ошибки. */
export default function ErrorPage({ retry }: ErrorPageProps) {
    return (
        <EmptyState>
            <CloudOff size={36} />
            <h1>Couldn’t load this page</h1>
            <p>Check your connection or try again in a moment.</p>
            <Button onClick={() => retry()}>Try again</Button>
        </EmptyState>
    );
}
