import type { ReactNode, Ref } from 'react';
import type { Post } from '@/shared/contracts';
import type { COVER_SIZES } from '../config/const';

/** В памяти вкладки сохраняется только последнее превью. */
export interface CoverPreview {
    /** Пост, для которого разрешено использовать превью. */
    id: number;
    /** Локальная JPEG-копия из canvas, без запроса к серверу. */
    src: string;
}

/** Сбой оставляет цветной фон и исключает повторный рендер изображения. */
export type CoverStatus = 'pending' | 'ready' | 'failed';

/** Параметры загрузки и кадрирования обложки. */
export interface CoverProps {
    /** Ссылка карточки на исходное изображение для создания превью. */
    ref?: Ref<HTMLImageElement>;
    /** Номер поста для маршрута обложки. */
    id: number;
    /** Вариант кадрирования и ширины изображения. */
    variant: keyof typeof COVER_SIZES;
    /** Запрашивать картинку сразу, если вариант не использует preload. */
    eager?: boolean;
}

/** Реальная карточка с действием, переданным родительским виджетом. */
export interface PostCardProps {
    /** Контекст закладок. Без него открыт общий каталог. */
    saved?: boolean;
    /** Публикация, которую открывает ссылка. */
    post: Post;
    /** Отдельное оформление первого поста или обычная карточка ленты. */
    view: 'featured' | 'grid' | 'list';
    /** Подсказка загрузки для видимых обложек. */
    eager?: boolean;
    /** Управление закладкой вне ссылки на статью. */
    action: ReactNode;
}

/** Заглушка для подгружаемой части ленты. */
export interface PostCardSkeletonProps {
    /** Дополнительные порции не содержат выделенной публикации. */
    view: Exclude<PostCardProps['view'], 'featured'>;
}
