/** Флажки, доступные отдельно и в совместном фильтре. */
export const TOGGLES = [
    ['questions', 'Contains questions'],
    ['offensive', 'Contains insults'],
    ['mine', 'My comments'],
] as const;

/** Имя поля формы, название фильтра и подсказка для ввода. */
export const FIELDS = [
    ['author', 'By author', 'Name or email'],
    ['phrase', 'Search by phrase', 'Words in a comment'],
    ['exclude', 'Exclude phrases', 'Separate phrases with commas'],
] as const;
