import type { ReactNode } from 'react';
import type { Account, Post } from '@/shared/contracts';

/** Общие закладки карточек и страницы чтения в текущей вкладке. */
export interface Bookmarks {
    /** Ключ сообщения об ошибке. Пустая строка скрывает предупреждение. */
    error: '' | 'Bookmarks.readFailed' | 'Bookmarks.writeFailed';
    /** Скрывает предупреждение до следующего сбоя. */
    dismiss: () => void;
    /** Перечитывает подборку при запуске и изменениях из соседних вкладок. */
    sync: () => void;
    /** Последняя успешно прочитанная или записанная подборка, новые посты в начале. */
    posts: Post[];
    /** Первая попытка чтения завершена, даже если хранилище недоступно. */
    ready: boolean;
    /** Возвращает false при ошибке чтения или записи и оставляет подборку без изменений. */
    toggle: (post: Post, onRemove?: () => void) => boolean | Promise<boolean>;
}

/** Область синхронизации закладок между вкладками. */
export interface BookmarksProviderProps {
    /** Без сессии подборка пуста. */
    account?: Account | null;
    /** Экраны с общим списком сохранённых постов. */
    children: ReactNode;
}

/** Оформление и действия кнопки сохранения. */
export interface BookmarkButtonProps {
    /** При добавлении сохраняется весь пост, при удалении проверяется его ID. */
    post: Post;
    /** Вызывается после успешного удаления для переноса фокуса в Saved. */
    onRemove?: () => void;
}

/** Действие для анимации текущего нажатия, независимо от обновлений из других вкладок. */
export type BookmarkAction = 'save' | 'remove';

/** Уведомление о недоступном или повреждённом локальном хранилище. */
export interface BookmarkNoticeProps {
    /** Сообщение о неудачном чтении или записи. */
    message: string;
    /** Скрывает предупреждение без повторного обращения к хранилищу. */
    dismiss: () => void;
}
