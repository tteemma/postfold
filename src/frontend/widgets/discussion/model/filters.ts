import { FIELDS, TOGGLES } from '../config/filters';
import type { Filters } from './types';

/** Готовые условия меню, включая сброс всех фильтров. */
export const PRESETS: [string, Filters][] = [
    ['All comments', {}],
    ['With replies', { replies: 'with' }],
    ['Without replies', { replies: 'without' }],
    ...TOGGLES.map(([key, label]): [string, Filters] => [label, { [key]: true }]),
];

/** Подпись кнопки учитывает число активных условий и выбранный пресет. */
export function selectedLabel(filters: Filters) {
    const keys = Object.keys(filters);
    if (keys.length === 0) return 'All comments';
    if (keys.length > 1) return keys.length + ' filters';
    const key = keys[0] as keyof Filters;
    return (
        PRESETS.find(([, preset]) => preset[key] === filters[key])?.[0] ??
        FIELDS.find(([field]) => field === key)?.[1] ??
        'Minimum subscribers'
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
