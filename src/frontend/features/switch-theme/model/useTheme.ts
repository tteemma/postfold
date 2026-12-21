import { useSyncExternalStore } from 'react';
import { savePreference } from '@/frontend/shared/lib/preferences';
import { THEME_STORAGE_KEY } from '../config/const';

function subscribe(notify: () => void) {
    const observer = new MutationObserver(notify);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
}

function isDark() {
    return document.documentElement.dataset.theme === 'dark';
}

function toggle() {
    const root = document.documentElement;
    const next = isDark() ? 'light' : 'dark';
    root.dataset.themeTransition = '';
    root.dataset.theme = next;
    savePreference(THEME_STORAGE_KEY, next);
}

/** После гидратации сверяет состояние переключателя с темой документа. */
export function useTheme() {
    const dark = useSyncExternalStore(subscribe, isDark, () => false);
    return { dark, toggle };
}
