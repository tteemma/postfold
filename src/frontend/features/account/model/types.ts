import type { ReactNode, RefObject, SubmitEventHandler } from 'react';
import type { Account } from '@/shared/contracts';

/** Запрошенный экран диалога. Гость при запросе профиля попадает на форму входа. */
export type AccountMode = 'auth' | 'profile' | null;

/** Данные корневого провайдера, общие для шапки и форм публикации. */
export interface AccountProviderProps {
    /** Публичный профиль из текущей сессии либо null для гостя. */
    account: Account | null;
    /** Поддерево с доступом к диалогу. */
    children: ReactNode;
}

/** Управление диалогом из формы входа или регистрации. */
export interface AccountFormProps {
    /** Закрывает нативный диалог после успеха или по выбору пользователя. */
    close: () => void;
}

/** Профиль монтируется заново при смене идентификатора пользователя. */
export interface ProfileProps extends AccountFormProps {
    /** Снимок для начальных значений полей и проверки изменений. */
    account: Account;
}

/** undefined сохраняет фото, null запрашивает удаление, Blob содержит новую миниатюру PNG. */
export type PhotoChange = Blob | null | undefined;

/** Состояние редактора до подтверждения изменений сервером. */
export interface ProfileEditor {
    /** Текст поля до нормализации на сервере. */
    name: string;
    /** Обновляет имя и букву на аватаре. */
    setName: (name: string) => void;
    /** URL сохранённой фотографии или локального превью, если фото выбрано. */
    preview: string | undefined;
    /** Поле для повторного выбора файла, в том числе того же самого. */
    input: RefObject<HTMLInputElement | null>;
    /** Ошибка текущей операции, пустая строка скрывает предупреждение. */
    error: string;
    /** Подготовка миниатюры, отправка формы или выход из аккаунта. */
    pending: boolean;
    /** Имя заполнено, есть изменения и нет незавершённых операций. */
    canSave: boolean;
    /** Проверяет исходный файл перед подготовкой миниатюры. */
    changePhoto: (file: File) => void;
    /** Отмечает фото для удаления при сохранении. */
    removePhoto: () => void;
    /** Отправляет имя и только явно выбранное изменение фотографии. */
    submit: SubmitEventHandler<HTMLFormElement>;
    /** Завершает сессию без сохранения черновика. */
    signOut: () => void;
}
