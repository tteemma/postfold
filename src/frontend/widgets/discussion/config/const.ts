/** Значение сортировки и ключи перевода названия и подсказки. */
export const SORT_OPTIONS = [
    ['top', 'Comments.top', 'Comments.topHint'],
    ['newest', 'Comments.newest', 'Comments.newestHint'],
] as const;

/** Флажки, доступные отдельно и в совместном фильтре. */
export const TOGGLES = [
    ['questions', 'Filters.questions'],
    ['offensive', 'Filters.offensive'],
    ['mine', 'Filters.mine'],
] as const;

/** Имя поля формы, название фильтра и подсказка для ввода. */
export const FIELDS = [
    ['author', 'Filters.author', 'Filters.authorHint'],
    ['phrase', 'Filters.phrase', 'Filters.phraseHint'],
    ['exclude', 'Filters.exclude', 'Filters.excludeHint'],
] as const;

/** Словарь для фильтра оскорблений. Сравниваются целые слова в нижнем регистре. */
export const INSULTS: ReadonlySet<string> = new Set([
    'idiot',
    'idiots',
    'moron',
    'stupid',
    'loser',
    'asshole',
    'dumbass',
    'jerk',
    'идиот',
    'идиотка',
    'идиоты',
    'дурак',
    'дура',
    'тупица',
    'дебил',
    'придурок',
    'мудак',
    'урод',
    'кретин',
]);
