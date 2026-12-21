import type { Account } from '@/shared/contracts';

/** Состояние шапки и формы входа для текущего дерева приложения. */
export interface AccountContextValue {
    /** null обозначает гостя. */
    account: Account | null;
    /** Открывает форму входа с возможностью регистрации. */
    openAuth: () => void;
    /** Показывает редактор действующего профиля. */
    openProfile: () => void;
}

/** Данные для фотографии или инициала, в том числе до сохранения профиля. */
export interface AvatarProps {
    /** Отсутствие URL включает запасной вариант с первой буквой имени. */
    account: Pick<Account, 'name' | 'avatar'>;
    /** Сторона изображения в пикселях, по умолчанию 40. */
    size?: number;
}
