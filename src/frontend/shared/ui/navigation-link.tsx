'use client';

import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import Link, { useLinkStatus } from 'next/link';
import { PendingNavigation } from './pending-navigation';
import { createPortal } from 'react-dom';
import type { ComponentProps } from 'react';

const move = keyframes`
  from { transform: translateX(-100%); }
  to { transform: translateX(300%); }
`;

const Progress = styled.span`
    position: fixed;
    inset: 0 0 auto;
    z-index: 10;
    pointer-events: none;
    height: 4px;
    animation: pf-delayed 120ms step-end;
    overflow: hidden;
    background: var(--wash);
    &::after {
        content: '';
        display: block;
        height: 100%;
        background: var(--accent);
        @media (prefers-reduced-motion: no-preference) {
            width: 34%;
            animation: ${move} 1.1s ease-in-out infinite;
        }
    }
`;

function NavigationProgress({ href }: { href: string }) {
    const { pending } = useLinkStatus();
    return pending
        ? createPortal(
              <>
                  <Progress role='status' aria-label='Loading page' />
                  <PendingNavigation href={href} />
              </>,
              document.body,
          )
        : null;
}

export function NavigationLink({ children, ...props }: ComponentProps<typeof Link>) {
    return (
        <Link {...props}>
            {children}
            <NavigationProgress href={typeof props.href === 'string' ? props.href : props.href.pathname ?? ''} />
        </Link>
    );
}
