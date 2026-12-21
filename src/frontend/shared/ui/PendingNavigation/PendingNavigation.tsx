'use client';

import { createContext, useContext, useLayoutEffect, useState } from 'react';
import { createStore, useStore, type StoreApi } from 'zustand';
import type { NavigationState, NavigationProviderProps, PendingNavigationProps } from './PendingNavigation.types';

const NavigationContext = createContext<StoreApi<NavigationState> | null>(null);

function createNavigationStore() {
    return createStore<NavigationState>((set) => ({
        href: null,
        report: (href) => set({ href }),
    }));
}

/** Разделяет подписку на цель и отправку уведомлений из ссылок. */
export function NavigationProvider({ children }: NavigationProviderProps) {
    const [store] = useState(createNavigationStore);
    return <NavigationContext value={store}>{children}</NavigationContext>;
}

function useNavigationStore() {
    const context = useContext(NavigationContext);
    const [store] = useState(() => context ?? createNavigationStore());
    return context ?? store;
}

/** Вне провайдера и до истечения задержки цель остаётся пустой. */
export function useDestination(): string | null {
    return useStore(useNavigationStore(), (state) => state.href);
}

/** Синхронно отменяет таймер и сбрасывает цель при размонтировании индикатора. */
export function PendingNavigation({ href }: PendingNavigationProps) {
    const report = useStore(useNavigationStore(), (state) => state.report);
    useLayoutEffect(() => {
        const timer = setTimeout(() => report(href), 120);
        return () => {
            clearTimeout(timer);
            report(null);
        };
    }, [href, report]);
    return null;
}
