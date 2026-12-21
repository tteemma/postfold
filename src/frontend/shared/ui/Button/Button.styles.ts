import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { NavigationLink } from '../NavigationLink';
import type { ControlProps } from './Button.types';

const action = css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: fit-content;
    border-radius: 40px;
    min-height: 46px;
    gap: var(--space);
    padding: 0 23px;
    font-size: var(--label);
    font-weight: 600;
    color: var(--paper);
    background: var(--ink);
    @media (hover: hover) and (pointer: fine) {
        &:hover {
            opacity: 0.85;
        }
    }
    @media (prefers-reduced-motion: no-preference) {
        transition:
            opacity var(--fast) var(--ease-out),
            transform var(--fast) var(--ease-out);
        &:active {
            transform: scale(var(--press));
        }
    }
`;

/** Сохраняет навигацию Next Link и индикатор перехода при оформлении кнопкой. */
export const ButtonLink = styled(NavigationLink)(action);
/** Оформляет подпись внутри ссылки без второго интерактивного элемента. */
export const ActionLabel = styled.span(action);
export const Control = styled.button<ControlProps>`
    display: flex;
    align-items: center;
    justify-content: center;
    ${({ variant }) => variant === 'primary' && action}
    ${({ variant }) =>
        variant === 'icon' &&
        css`
            width: var(--control-size);
            height: var(--control-size);
            border-radius: 50%;
            @media (prefers-reduced-motion: no-preference) {
                transition: transform var(--fast) var(--ease-out);
                &:active {
                    transform: scale(var(--press));
                }
            }
        `}
`;
