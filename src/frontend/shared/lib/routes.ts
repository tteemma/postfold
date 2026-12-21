export const postUrl = (id: number) => `/post-${id}`;
export const commentsUrl = (id: number) => `${postUrl(id)}-comments`;
export function parsePostSlug(slug: string) {
    const match = /^post-([1-9]\d*)(-comments)?$/.exec(slug);
    if (!match) return null;
    const id = Number(match[1]);
    return Number.isSafeInteger(id) ? { id, comments: Boolean(match[2]) } : null;
}

export function isSaved(value: string | string[] | undefined) {
    return Array.isArray(value) ? value.length === 1 && value[0] === '1' : value === '1';
}
