'use client';

import { useTranslations } from 'next-intl';
import type { ErrorPageProps } from './error.types';
import { Button, EmptyState } from '@/frontend/shared/ui';
import { CloudOff } from 'lucide-react';

/** Предлагает повторить загрузку без вывода подробностей серверной ошибки. */
export default function ErrorPage({ retry }: ErrorPageProps) {
    const t = useTranslations();
    return (
        <EmptyState>
            <CloudOff size={36} />
            <h1>{t('Error.title')}</h1>
            <p>{t('Error.description')}</p>
            <Button onClick={() => retry()}>{t('Common.retry')}</Button>
        </EmptyState>
    );
}
