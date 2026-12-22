import type { Post, PostNeighbors } from '@/shared/contracts';

/** В обсуждении ссылка ведёт к статье, в статье — к ленте. */
export interface PostNavigationProps {
    /** Контекст закладок. Без него открыт общий каталог. */
    saved?: boolean;
    /** Статья для возврата и закладки, только на странице обсуждения. */
    post?: Post;
}

/** Обложка с переходами к соседним статьям. */
export interface PostSwitcherProps {
    /** Контекст закладок. Без него открыт общий каталог. */
    saved?: boolean;
    /** Текущая публикация. */
    id: number;
    /** На границе каталога отсутствующее направление скрыто. */
    neighbors: PostNeighbors;
    /** Позиция прочитанной статьи в ленте, отсутствует при ошибке загрузки. */
    position?: number;
}
