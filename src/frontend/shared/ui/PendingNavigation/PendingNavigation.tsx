'use client';

import { createContext, useContext, useLayoutEffect, useState } from 'react';

import type { NavigationProviderProps, PendingNavigationProps } from './PendingNavigation.types';

const Destination = createContext<string | null>(null);
const Report = createContext<(href: string | null) => void>(() => {});

/** Разделяет подписку на цель и отправку уведомлений из ссылок. */
export function NavigationProvider({ children }: NavigationProviderProps) {
    const [href, setHref] = useState<string | null>(null);
    return (
        <Report.Provider value={setHref}>
            <Destination.Provider value={href}>{children}</Destination.Provider>
        </Report.Provider>
    );
}

/** Возвращает null до срабатывания задержки или после завершения перехода. */
export function useDestination(): string | null {
    return useContext(Destination);
}

/** Синхронно отменяет таймер и сбрасывает цель при размонтировании индикатора. */
export function PendingNavigation({ href }: PendingNavigationProps) {
    const report = useContext(Report);
    useLayoutEffect(() => {
        const timer = setTimeout(() => report(href), 120);
        return () => {
            clearTimeout(timer);
            report(null);
        };
    }, [href, report]);
    return null;
}
