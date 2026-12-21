import styled from '@emotion/styled';
import { Button } from '@/frontend/shared/ui';

export const Footer = styled.div`
    margin: 36px auto 0;
    color: var(--muted);
    text-align: center;
    overflow-anchor: none;
    button {
        margin: 0 auto;
    }
    [role='status'] + button {
        margin-top: 18px;
    }
`;
export const Toolbar = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 42px 0 24px;
    h1,
    h2 {
        font-size: clamp(26px, 2.8vw, 34px);
        letter-spacing: -0.035em;
        font-weight: 630;
        white-space: nowrap;
        margin-right: auto;
    }
    @media (max-width: 374px) {
        gap: 6px;
        h2 {
            font-size: 22px;
        }
    }
    @media (max-width: 700px) {
        margin: 28px 0 18px;
    }
    .saved-feed & {
        margin-top: 12px;
    }
`;
export const Infinite = styled(Button)`
    height: 44px;
    padding: 0 14px;
    gap: 8px;
    border-radius: 13px;
    color: var(--ink);
    background: var(--wash);
    font-size: var(--label);
    font-weight: 600;
    white-space: nowrap;
    transition:
        color var(--fast),
        background-color var(--fast);
    &[aria-pressed='true'] {
        color: var(--paper);
        background: var(--ink);
    }
    @media (max-width: 480px) {
        width: 44px;
        padding: 0;
        span {
            display: none;
        }
    }
`;
export const Marker = styled.div`
    height: 1px;
`;
export const Cards = styled.div`
    overflow-anchor: none;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 40px 26px;
    @media (max-width: 960px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 36px 20px;
    }
    @media (max-width: 640px) {
        grid-template-columns: 100%;
    }
    > [aria-hidden] {
        animation: pf-delayed 120ms step-end;
    }
    &[data-view='list'] {
        grid-template-columns: 100%;
        gap: 22px;
    }
`;

export const Pending = styled.span`
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
`;
