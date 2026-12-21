import type { ComponentProps } from 'react';

/** Вариант оформления, определённый до передачи в Emotion. */
export interface ControlProps {
    /** Кнопка действия, круглая иконка или оформление родительского компонента. */
    variant: 'primary' | 'icon' | 'plain';
}

/** Нативные атрибуты кнопки, включая ref и явный тип отправки формы. */
export interface ButtonProps extends ComponentProps<'button'> {
    /** Без указания варианта используется основная кнопка. */
    variant?: ControlProps['variant'];
}
