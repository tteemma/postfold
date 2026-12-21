import { THEME_STORAGE_KEY } from '../config/const';

// Браузер выполняет функцию отдельно от модуля, поэтому ключ передаётся аргументом.
function restoreTheme(storageKey: string) {
    try {
        if (localStorage.getItem(storageKey) === 'dark') {
            document.documentElement.dataset.theme = 'dark';
        }
    } catch {
        // При недоступном хранилище остаётся светлая тема.
    }
}

/** Восстанавливает тему в <head> до первой отрисовки страницы. */
export function ThemeScript() {
    return <script>{`(${restoreTheme.toString()})(${JSON.stringify(THEME_STORAGE_KEY)})`}</script>;
}
