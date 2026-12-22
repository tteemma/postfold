import type { SubmitEvent } from 'react';
import type { CommentData } from '@/shared/contracts';

/** Определяет назначение публикации и способ обновления обсуждения после ответа сервера. */
export interface PublishCommentFormProps {
    /** Пост, к которому относится обсуждение. */
    postId: number;
    /** Ключ корня ветки. Без него форма создаёт новую ветку. */
    parentKey?: string;
    /** Закрывает редактор ответа при отмене и после успешной публикации. */
    onCancel?: () => void;
    /** Передаёт подтверждённую сервером запись виджету обсуждения. */
    onPublished: (comment: CommentData) => void;
}

/** Ошибки валидации и отправки различаются сообщениями, обе сохраняют черновик. */
export type PublishStatus = 'ready' | 'pending' | 'limited' | 'failed' | 'invalid' | 'posted';

/** Состояние одной формы, общее для новой ветки и ответа. */
export interface CommentDraft {
    /** Текст до серверной нормализации. */
    body: string;
    /** Обновляет черновик при вводе и вставке эмодзи. */
    setBody: (body: string) => void;
    /** Состояние для сообщения под полем ввода. */
    status: PublishStatus;
    /** Пока запрос выполняется, повторная отправка и отмена недоступны. */
    pending: boolean;
    /** Показывает действия формы. Для ответа они доступны сразу. */
    expanded: boolean;
    /** Открывает действия и сбрасывает сообщение при получении фокуса. */
    expand: () => void;
    /** Видимость палитры эмодзи. */
    emoji: boolean;
    /** Показывает или скрывает палитру без изменения текста. */
    setEmoji: (visible: boolean) => void;
    /** Сбрасывает редактор и уведомляет родителя о закрытии. */
    close: () => void;
    /** Проверяет черновик и отправляет его вместе с идентификатором автора из формы. */
    submit: (event: SubmitEvent<HTMLFormElement>) => Promise<void>;
}
