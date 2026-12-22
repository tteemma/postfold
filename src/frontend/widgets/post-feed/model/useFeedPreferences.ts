import { useEffect, useState } from 'react';
import { savePreference } from '@/frontend/shared/lib/preferences';
import { INFINITE_KEY, VIEW_KEY } from '../config/const';
import type { View } from './types';

/** Применяет настройки после гидратации и синхронизирует только изменённый ключ. */
export function useFeedPreferences() {
    const [view, setView] = useState<View | null>(null);
    const [infinite, setInfinite] = useState(false);
    useEffect(() => {
        function read(event?: StorageEvent) {
            const key = event?.key ?? null;
            try {
                if (key === null || key === VIEW_KEY)
                    setView(localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid');
                if (key === null || key === INFINITE_KEY) setInfinite(localStorage.getItem(INFINITE_KEY) === 'true');
            } catch {
                setView((current) => current ?? 'grid');
            }
        }
        read();
        window.addEventListener('storage', read);
        return () => window.removeEventListener('storage', read);
    }, []);
    function changeView(next: View) {
        setView(next);
        savePreference(VIEW_KEY, next);
    }
    function toggleInfinite() {
        const next = !infinite;
        setInfinite(next);
        savePreference(INFINITE_KEY, String(next));
    }
    const canObserve = view !== null && typeof IntersectionObserver === 'function';
    return {
        canObserve,
        infinite: canObserve && infinite,
        toggleInfinite,
        ready: view !== null,
        view: view ?? 'grid',
        changeView,
    };
}
