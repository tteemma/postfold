/** Пытается сохранить настройку в localStorage. Ошибка записи не отменяет уже применённый выбор. */
export function savePreference(key: string, value: string) {
    try {
        localStorage.setItem(key, value);
    } catch {
        // Браузер может запретить доступ к localStorage или исчерпать квоту.
    }
}
