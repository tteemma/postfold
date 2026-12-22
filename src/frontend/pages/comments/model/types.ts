import type { ReactNode } from 'react';
import type { getComments } from '@/server/comments';

/** Отдельная страница публичного обсуждения. */
export interface CommentsPageProps {
    /** Контекст закладок. Без него открыт общий каталог. */
    saved?: boolean;
    /** Проверенный маршрутизатором номер поста. */
    id: number;
}

/** Результат запроса передаётся внутрь Suspense без повторной загрузки. */
export interface CommentsProps extends CommentsPageProps {
    /** Ожидающий ответ, включая состояния отсутствия или недоступности. */
    request: ReturnType<typeof getComments>;
}

/** Содержимое под заголовком обсуждения. */
export interface CommentBodyProps extends CommentsPageProps {
    /** Потоковая часть страницы вместе с резервной разметкой. */
    children: ReactNode;
}
