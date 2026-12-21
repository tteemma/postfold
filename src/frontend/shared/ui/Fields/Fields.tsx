'use client';
import type { TextFieldProps, TextAreaProps } from './Fields.types';
import * as S from './Fields.styles';

/** Связывает подпись с полем без отдельного идентификатора. */
export function TextField({ label, ...props }: TextFieldProps) {
    return (
        <S.Field>
            {label}
            <input {...props} />
        </S.Field>
    );
}
/** Передаёт нативные ограничения длины и события в textarea. */
export function TextArea({ label, ...props }: TextAreaProps) {
    return (
        <S.Field>
            {label}
            <textarea {...props} />
        </S.Field>
    );
}
