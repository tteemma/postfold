import type { ReactNode } from 'react';
import type { CommentData } from '@/shared/contracts';

/** Отдельная запись обсуждения. Управление веткой остаётся у виджета. */
export interface CommentProps {
    /** Текст и публичные сведения об авторе. */
    comment: CommentData;
    /** Скрывает запись без размонтирования вложенной формы. */
    hidden?: boolean;
    /** Выделяет аватар текущего пользователя. */
    mine?: boolean;
    /** При отсутствии фотографии показывается первая буква имени. */
    photo?: ReactNode;
    /** Включает подсветку новой публикации. */
    fresh?: boolean;
    /** Действия, форма ответа и вложенные комментарии. */
    children?: ReactNode;
}
