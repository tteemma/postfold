import type { Post, PostNeighbors } from '@/shared/contracts';

/** В обсуждении ссылка ведёт к статье, в статье — к ленте. */
export interface PostNavigationProps {
    /** Статья для возврата и закладки, только на странице обсуждения. */
    post?: Post;
}

/** Обложка с переходами к соседним статьям. */
export interface PostSwitcherProps {
    /** Текущая публикация. */
    id: number;
    /** На границе каталога отсутствующее направление скрыто. */
    neighbors: PostNeighbors;
    /** Позиция прочитанной статьи в ленте, отсутствует при ошибке загрузки. */
    position?: number;
}
