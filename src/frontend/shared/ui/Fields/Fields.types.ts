import type { ComponentProps } from 'react';

/** Однострочное поле с видимой подписью. */
export interface TextFieldProps extends ComponentProps<'input'> {
    /** Доступное имя, если оно не переопределено атрибутами ARIA. */
    label: string;
}

/** Многострочное поле с нативным изменением высоты. */
export interface TextAreaProps extends ComponentProps<'textarea'> {
    /** Видимая подпись поля ввода. */
    label: string;
}
