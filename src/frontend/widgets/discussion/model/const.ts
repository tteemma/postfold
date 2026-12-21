import { FIELDS, TOGGLES } from '../config/const';
import type { FilterLabel, Filters, PostActivity } from './types';

/** Стабильное начальное состояние поста без публикаций и лайков в текущей вкладке. */
export const EMPTY_POST: PostActivity = { added: [], likes: {} };

/** Готовые условия меню, включая сброс всех фильтров. */
export const PRESETS: [FilterLabel, Filters][] = [
    ['Filters.all', {}],
    ['Filters.withReplies', { replies: 'with' }],
    ['Filters.withoutReplies', { replies: 'without' }],
    ...TOGGLES.map(([key, label]): [FilterLabel, Filters] => [label, { [key]: true }]),
];

/** Пункты меню в порядке отображения. Готовые условия применяются сразу, остальные открывают форму. */
export const FILTER_OPTIONS = [
    ...PRESETS.map(([name, filters]) => ({ name, filters })),
    ...FIELDS.map(([editor, name]) => ({ name, editor })),
    { name: 'Filters.subscribers', editor: 'subscribers' },
    { name: 'Filters.multiple', editor: 'multiple' },
] as const;
