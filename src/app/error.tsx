'use client';

import { Button, EmptyState } from '@/frontend/shared/ui';
import { CloudOff } from 'lucide-react';

export default function ErrorPage({ retry }: { retry: () => void }) {
    return (
        <EmptyState>
            <CloudOff size={36} />
            <h1>Couldn’t load this page</h1>
            <p>Check your connection or try again in a moment.</p>
            <Button onClick={() => retry()}>Try again</Button>
        </EmptyState>
    );
}
