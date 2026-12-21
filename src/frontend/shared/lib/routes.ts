/** Канонический адрес статьи без параметров ленты. */
export const postUrl = (id: number) => `/post-${id}`;
/** Обсуждение открывается в том же динамическом сегменте, что и пост. */
export const commentsUrl = (id: number) => `${postUrl(id)}-comments`;
/** Проверяет весь сегмент, отклоняя ведущие нули и небезопасные целые числа. */
export function parsePostSlug(slug: string) {
    const match = /^post-([1-9]\d*)(-comments)?$/.exec(slug);
    if (!match) return null;
    const id = Number(match[1]);
    return Number.isSafeInteger(id) ? { id, comments: Boolean(match[2]) } : null;
}

/** Для сервера и шапки одинаково трактует повторный параметр saved как отключённый фильтр. */
export function isSaved(value: string | string[] | undefined) {
    return Array.isArray(value) ? value.length === 1 && value[0] === '1' : value === '1';
}
