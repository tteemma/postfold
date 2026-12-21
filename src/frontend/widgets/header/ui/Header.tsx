'use client';

import { Suspense } from 'react';
import { Bookmark, Newspaper } from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import { NavigationLink } from '@/frontend/shared/ui';
import { isSaved } from '@/frontend/shared/lib/routes';
import { AccountButton } from '@/frontend/features/account';
import { ThemeToggle } from '@/frontend/features/switch-theme';
import * as S from './Header.styles';

/** Ограничивает ожидание параметров адреса ссылками внутри общей панели. */
export function Header() {
    return (
        <S.Bar>
            <nav aria-label='Main'>
                <Suspense fallback={null}>
                    <HeaderLinks />
                </Suspense>
            </nav>
        </S.Bar>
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
