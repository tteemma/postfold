'use client';
import styled from '@emotion/styled';
import type { ComponentProps } from 'react';
const Field = styled.label`
    display: block;
    font-size: var(--label);
    font-weight: 570;
    input,
    textarea {
        display: block;
        font-size: 16px;
        width: 100%;
        padding: 12px 15px;
        margin-top: 7px;
        border: 1px solid var(--field-border);
        font-weight: 400;
        background: var(--paper);
        border-radius: var(--radius-small);
        transition: border-color var(--fast) var(--ease-out);
        &:focus {
            border-color: var(--accent);
        }
        &:user-invalid,
        &[aria-invalid='true'] {
            border-color: light-dark(#b12c25, #ff978f);
        }
    }
    textarea {
        min-height: 110px;
        resize: vertical;
    }
`;
export function TextField({ label, ...props }: ComponentProps<'input'> & { label: string }) {
    return (
        <Field>
            {label}
            <input {...props} />
        </Field>
    );
}
export function TextArea({ label, ...props }: ComponentProps<'textarea'> & { label: string }) {
    return (
        <Field>
            {label}
            <textarea {...props} />
        </Field>
    );
}
