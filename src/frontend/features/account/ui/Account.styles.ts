import styled from '@emotion/styled';
import { Button } from '@/frontend/shared/ui';

export const Trigger = styled(Button)`
    font-weight: 600;
    font-size: 15px;
    white-space: nowrap;
    gap: 7px;
    min-height: 40px;
    border-radius: 24px;
    background: var(--ink);
    color: var(--paper);
    padding: 0 18px;
    svg {
        display: none;
    }
    &[data-avatar] {
        width: 40px;
        padding: 0;
    }
    @media (max-width: 700px) {
        width: 40px;
        padding: 0;
        span {
            display: none;
        }
        svg {
            display: block;
        }
    }
`;

export const Panel = styled.dialog`
    width: min(410px, 92vw);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--paper);
    color: var(--ink);
    padding: clamp(20px, 5vw, 32px);
    overflow-wrap: anywhere;
    &::backdrop {
        background: #11131880;
    }
    form {
        display: grid;
        gap: 18px;
    }
    h2 {
        padding-right: 38px;
        letter-spacing: -0.035em;
        font-size: 26px;
    }
    button[aria-label='Close'] {
        position: absolute;
        right: 12px;
        top: 12px;
    }
    button[type='submit'] {
        width: 100%;
    }
    small {
        display: block;
        margin-top: 6px;
        color: var(--muted);
    }
    p {
        text-align: center;
        font-size: 14px;
        color: var(--muted);
    }
    p button {
        color: var(--ink);
        font-weight: 650;
        text-decoration: underline;
    }
    [role='alert'] {
        color: light-dark(#b12c25, #ff978f);
    }
`;
