'use client';
import styled from '@emotion/styled';

export const Reader = styled.article`
    max-width: 830px;
    margin: auto;
    overflow-wrap: anywhere;
    @media (prefers-reduced-motion: no-preference) {
        h1 {
            animation: pf-enter var(--settle) var(--ease-out);
        }
        h1 + div {
            animation: pf-enter var(--settle) var(--ease-out) 35ms backwards;
        }
    }
    @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
        > nav a svg {
            transition: transform var(--fast) var(--ease-out);
        }
        > nav a:hover svg {
            transform: translateX(-3px);
        }
    }
    h1 {
        font-size: clamp(30px, 3.6vw, 46px);
        letter-spacing: -0.04em;
        line-height: 1.1;
    }
    > div > p {
        font-size: clamp(18px, 1.5vw, 20px);
        line-height: 1.58;
        margin: 22px 0 24px;
        white-space: normal;
    }
    > div > p:first-letter {
        text-transform: uppercase;
    }
    @media (max-width: 700px) {
        > div > p {
            margin: 18px 0 22px;
        }
    }
`;
export const Byline = styled.div`
    display: flex;
    align-items: center;
    gap: 7px;
    margin: 13px 0 18px;
    color: var(--muted);
    font-size: 15px;
    font-weight: 500;
    button {
        margin-left: auto;
    }
    @media (max-width: 360px) {
        gap: 4px;
        font-size: 13px;
        button[data-label] {
            padding: 0 10px;
        }
    }
    span[aria-hidden] {
        margin: 0 3px;
    }
`;

export const Thread = styled.div`
    max-width: 830px;
    margin: 32px auto 0;
    border-top: 1px solid var(--line);
    overflow-wrap: anywhere;
    &:empty {
        display: none;
    }
`;
export const Content = styled.div`
    position: relative;
    &[aria-busy='true'] {
        > span[role='status'] {
            position: absolute;
            inset: 0;
            pointer-events: none;
        }
        > h1,
        > p,
        > div:not(:has(nav)) {
            background: var(--wash);
            color: transparent;
            border-radius: var(--radius-small);
            > * {
                visibility: hidden;
            }
        }
        .cover img {
            opacity: 0.4;
        }
    }
`;
