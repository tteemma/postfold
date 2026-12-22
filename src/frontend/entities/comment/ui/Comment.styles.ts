import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';

const highlight = keyframes`
  from { background-color: color-mix(in srgb, var(--accent) 14%, transparent); }
  to { background-color: transparent; }
`;

export const Entry = styled.section`
    &[data-fresh] {
        animation: ${highlight} 600ms var(--ease-out);
        @media (prefers-reduced-motion: no-preference) {
            animation:
                ${highlight} 600ms var(--ease-out),
                pf-enter var(--settle) var(--ease-out);
        }
    }
    position: relative;
    padding: 10px 0 12px;
    overflow-wrap: anywhere;
`;

export const Byline = styled.strong`
    display: block;
    margin-left: 54px;
    font-size: 14px;
    font-weight: 650;
    padding-right: 36px;
    small {
        color: var(--muted);
        font-weight: 400;
        font-size: 13px;
    }
    > button {
        position: absolute;
        right: 0;
        top: 0;
        width: 36px;
        height: 36px;
        border-radius: 50%;
    }
    > button:hover,
    > button[data-state='open'] {
        background: var(--wash);
    }
`;

export const Avatar = styled.span`
    position: absolute;
    display: grid;
    place-items: center;
    border-radius: 50%;
    width: 40px;
    height: 40px;
    flex: none;
    text-transform: uppercase;
    font-weight: 620;
    font-size: 18px;
    background: #ffdec7;
    color: #7e350f;
    &[data-color='mine'] {
        background: var(--ink);
        color: var(--paper);
    }
    &[data-color='1'] {
        background: #cee8e2;
        color: #1c554e;
    }
    &[data-color='0'] {
        background: #dbe7f9;
        color: #365273;
    }
`;

export const Body = styled.p`
    margin: 4px 0 0 54px;
    white-space: pre-wrap;
    font-size: 15px;
    line-height: 1.5;
`;

export const Mention = styled.span`
    font-weight: 650;
    background: var(--wash);
    border-radius: 4px;
`;
