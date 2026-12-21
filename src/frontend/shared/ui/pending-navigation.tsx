'use client';

import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react';

const Destination = createContext<string | null>(null);
const Report = createContext<(href: string | null) => void>(() => {});

export function NavigationProvider({ children }: { children: ReactNode }) {
    const [href, setHref] = useState<string | null>(null);
    return (
        <Report.Provider value={setHref}>
            <Destination.Provider value={href}>{children}</Destination.Provider>
        </Report.Provider>
    );
}

export function useDestination() {
    return useContext(Destination);
}

export function PendingNavigation({ href }: { href: string }) {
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
