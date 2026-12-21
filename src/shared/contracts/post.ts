import { z } from 'zod';

/** Поля публикации, которые можно принимать от API и восстанавливать из закладок браузера. */
export const postSchema = z.object({
    id: z.number().int().positive(),
    userId: z.number(),
    title: z.string(),
    body: z.string(),
});

/** Публикация после проверки схемой JSONPlaceholder. */
export type Post = z.infer<typeof postSchema>;

/** Порция ленты без дополнительной записи, запрошенной для проверки продолжения. */
export interface PostPage {
    /** Публикации в порядке API. Пустой массив допустим при успешном ответе. */
    posts: Post[];
    /** false означает, что в ответе больше нет записей после этой порции. */
    more: boolean;
}

/** Адреса соседей определяются по всему каталогу либо по резервному диапазону ID. */
export interface PostNeighbors {
    /** Идентификатор предыдущей публикации или null на нижней границе. */
    previous: number | null;
    /** Идентификатор следующей публикации или null на верхней границе. */
    next: number | null;
}
