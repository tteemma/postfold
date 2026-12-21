'use client';
import type { ButtonProps } from './Button.types';
import * as S from './Button.styles';

export { ButtonLink, ActionLabel } from './Button.styles';

/** Внутри формы только явный type="submit" запускает отправку. */
export function Button({ type = 'button', variant = 'primary', ...props }: ButtonProps) {
    return <S.Control type={type} variant={variant} {...props} />;
}
