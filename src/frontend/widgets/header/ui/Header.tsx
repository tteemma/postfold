'use client';
import { Suspense } from 'react';
import { Bookmark, Newspaper } from 'lucide-react';
import styled from '@emotion/styled';
import { NavigationLink } from '@/frontend/shared/ui';
import { usePathname, useSearchParams } from 'next/navigation';
import { isSaved } from '@/frontend/shared/lib/routes';
import { AccountButton } from '@/frontend/features/account';
import { ThemeToggle } from '@/frontend/features/switch-theme';

const Bar = styled.header`
    border-bottom: 1px solid var(--line);
    @media (prefers-reduced-motion: no-preference) {
        animation: pf-enter var(--settle) var(--ease-out);
        a[aria-current]:after {
            animation: pf-unfold var(--settle) var(--ease-out);
        }
    }
    nav,
    a {
        display: flex;
        align-items: center;
    }
    nav {
        width: var(--content-width);
        margin: auto;
        height: 80px;
        gap: 34px;
        font-weight: 500;
    }
    a {
        position: relative;
        gap: 8px;
        height: 100%;
        color: var(--muted);
    }
    .brand {
        color: var(--ink);
        margin-right: auto;
        font-weight: 810;
        letter-spacing: -1.4px;
        font-size: 29px;
        gap: 9px;
    }
    .brand svg {
        color: var(--accent);
    }
    a[aria-current],
    a:hover {
        color: var(--ink);
    }
    a[aria-current]:after {
        content: '';
        position: absolute;
        inset: auto 0 -1px;
        height: 3px;
        background: var(--accent);
        border-radius: 3px;
    }
    @media (max-width: 700px) {
        nav {
            height: 68px;
            gap: 12px;
            font-size: 14px;
        }
        .brand {
            font-size: 24px;
            gap: 6px;
        }
        .brand svg {
            width: 29px;
        }
        a:not(.brand) svg {
            display: none;
        }
    }
    @media (max-width: 430px) {
        nav {
            gap: 9px;
        }
        .brand {
            font-size: 21px;
        }
        .brand svg {
            width: 24px;
        }
    }
    @media (max-width: 359px) {
        .brand {
            font-size: 0;
            gap: 0;
        }
    }
`;
export function Header() {
    return (
        <Bar>
            <nav aria-label='Main'>
                <Suspense fallback={null}>
                    <HeaderLinks />
                </Suspense>
            </nav>
        </Bar>
    );
}

function HeaderLinks() {
    const home = usePathname() === '/';
    const saved = isSaved(useSearchParams().getAll('saved'));
    return (
        <>
            <NavigationLink href='/' className='brand'>
                <svg aria-hidden='true' viewBox='0 0 36 36' width='36' height='36' fill='currentColor'>
                    <path d='M1 10 18 2l17 8-17 8zM1 18l5.5-2.6L18 21l11.5-5.6L35 18l-17 8zM1 26l5.5-2.6L18 29l11.5-5.6L35 26l-17 8z' />
                </svg>
                Postfold
            </NavigationLink>
            <NavigationLink aria-current={home && !saved ? 'page' : undefined} href='/'>
                <Newspaper size={18} />
                All posts
            </NavigationLink>
            <NavigationLink aria-current={home && saved ? 'page' : undefined} href='/?saved=1'>
                <Bookmark size={18} />
                Saved
            </NavigationLink>
            <ThemeToggle />
            <AccountButton />
        </>
    );
}
