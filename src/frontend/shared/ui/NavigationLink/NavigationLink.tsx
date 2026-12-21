'use client';
import { useTranslations } from 'next-intl';
import Link, { useLinkStatus } from 'next/link';
import { createPortal } from 'react-dom';
import { PendingNavigation, type PendingNavigationProps } from '../PendingNavigation';
import type { NavigationLinkProps } from './NavigationLink.types';
import * as S from './NavigationLink.styles';

function NavigationProgress({ href }: PendingNavigationProps) {
    const t = useTranslations();
    const { pending } = useLinkStatus();
    if (!pending) return null;
    return createPortal(
        <>
            <S.Progress role='status' aria-label={t('Common.loading')} />
            <PendingNavigation href={href} />
        </>,
        document.body,
    );
}

/** Оставляет навигацию Next.js и выводит индикатор вне контекста наложения ссылки. */
export function NavigationLink({ children, ...props }: NavigationLinkProps) {
    const destination = typeof props.href === 'string' ? props.href : props.href.pathname ?? '';
    return (
        <Link {...props}>
            {children}
            <NavigationProgress href={destination} />
        </Link>
    );
}
