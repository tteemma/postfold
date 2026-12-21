import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';

const move = keyframes`
  from { transform: translateX(-100%); }
  to { transform: translateX(300%); }
`;

export const Progress = styled.span`
    position: fixed;
    inset: 0 0 auto;
    z-index: 10;
    pointer-events: none;
    height: 4px;
    animation: pf-delayed 120ms step-end;
    overflow: hidden;
    background: var(--wash);
    &::after {
        content: '';
        display: block;
        height: 100%;
        background: var(--accent);
        @media (prefers-reduced-motion: no-preference) {
            width: 34%;
            animation: ${move} 1.1s ease-in-out infinite;
        }
    }
`;
