'use client';
import Link, { useLinkStatus } from 'next/link';
import { createPortal } from 'react-dom';
import { PendingNavigation, type PendingNavigationProps } from '../PendingNavigation';
import type { NavigationLinkProps } from './NavigationLink.types';
import * as S from './NavigationLink.styles';

function NavigationProgress({ href }: PendingNavigationProps) {
    const { pending } = useLinkStatus();
    return pending
        ? createPortal(
              <>
                  <S.Progress role='status' aria-label='Loading page' />
                  <PendingNavigation href={href} />
              </>,
              document.body,
          )
        : null;
}

/** Оставляет навигацию Next.js и выводит индикатор вне контекста наложения ссылки. */
export function NavigationLink({ children, ...props }: NavigationLinkProps) {
    return (
        <Link {...props}>
            {children}
            <NavigationProgress href={typeof props.href === 'string' ? props.href : props.href.pathname ?? ''} />
        </Link>
    );
}
