import { FIELDS, TOGGLES } from '../config/const';
import { FILTER_OPTIONS, PRESETS } from './const';
import type { FilterLabel, Filters } from './types';

/** Без данных о подписчиках порог по их числу недоступен. */
export function filterOptions(subscribers: boolean) {
    if (subscribers) return FILTER_OPTIONS;
    return FILTER_OPTIONS.filter((option) => !('editor' in option) || option.editor !== 'subscribers');
}

/** Подпись кнопки учитывает число активных условий и выбранный пресет. */
export function selectedLabel(filters: Filters): FilterLabel {
    const keys = Object.keys(filters);
    if (keys.length === 0) return 'Filters.all';
    if (keys.length > 1) return 'Filters.multiple';
    const key = keys[0] as keyof Filters;
    return (
        PRESETS.find(([, preset]) => preset[key] === filters[key])?.[0] ??
        FIELDS.find(([field]) => field === key)?.[1] ??
        'Filters.subscribers'
    );
}

/** Оставляет только заполненные поля, сохраняя явно заданный нулевой порог. */
export function readFilters(form: FormData): Filters {
    const result: Filters = {};
    const replies = form.get('replies');
    if (replies === 'with' || replies === 'without') result.replies = replies;
    for (const [flag] of TOGGLES) {
        if (form.has(flag)) result[flag] = true;
    }
    for (const [key] of FIELDS) {
        const text = form.get(key)?.toString().trim();
        if (text) result[key] = text;
    }
    const subscribers = form.get('subscribers');
    if (subscribers) result.subscribers = Number(subscribers);

    return result;
}
