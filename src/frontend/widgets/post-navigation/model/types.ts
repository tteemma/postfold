import type { Post, PostNeighbors } from '@/shared/contracts';

/** На странице статьи доступны только ссылки на соседей. */
interface ReaderNavigation {
    /** Полная статья для показа ссылок не нужна. */
    post?: never;
    /** Границы каталога представлены отсутствующим соседом. */
    neighbors: PostNeighbors;
}

/** На странице обсуждения нужны данные для закладки и возврата к статье. */
interface DiscussionNavigation {
    /** Статья, которой принадлежит обсуждение. */
    post: Post;
    /** В обсуждении нет перехода к соседней статье. */
    neighbors?: never;
}

/** Контекст страницы определяет взаимоисключающие наборы действий. */
export type PostNavigationProps = ReaderNavigation | DiscussionNavigation;
