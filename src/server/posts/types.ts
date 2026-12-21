import type { Post, PostNeighbors, PostPage } from '@/shared/contracts';

/** Результат действия Show More. Ошибка источника отличается от успешной последней порции. */
export type LoadMoreResult =
    | { readonly status: 'ok'; readonly page: PostPage }
    | { readonly status: 'invalid' }
    | { readonly status: 'unavailable' };

/** Данные для чтения статьи. Подтверждённое отсутствие статьи передаётся отдельно как null. */
export interface Reader {
    /** undefined сохраняет навигацию и позволяет показать повторную загрузку при сбое обоих источников. */
    post: Post | undefined;
    /** Соседи по каталогу или последовательным номерам при недоступном каталоге. */
    neighbors: PostNeighbors;
    /** Позиция с единицы в каталоге, при недоступности каталога — последовательный номер. */
    position: number;
}
