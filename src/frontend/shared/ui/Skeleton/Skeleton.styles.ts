import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';

const sweep = keyframes`
  from { transform: translateX(-100%); }
  to { transform: translateX(100%); }
`;

export const Bar = styled.span`
    display: block;
    position: relative;
    overflow: hidden;
    max-width: 100%;
    background: color-mix(in srgb, var(--ink) 9%, var(--paper));
    @media (prefers-reduced-motion: no-preference) {
        &::after {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(
                100deg,
                transparent 15%,
                color-mix(in srgb, var(--paper) 55%, transparent),
                transparent 85%
            );
            animation: ${sweep} 1.6s ease-in-out infinite;
        }
    }
`;
