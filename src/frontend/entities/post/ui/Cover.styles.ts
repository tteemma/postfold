import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';

const develop = keyframes`
  from {opacity:.82;}
`;

const drift = keyframes`
  to { scale: 1.045; }
`;

export const Loading = styled.div`
    position: absolute;
    inset: 0;
    animation: pf-delayed 120ms step-end;
`;

export const Frame = styled.div`
    position: relative;
    overflow: hidden;
    background: var(--wash);
    &[data-failed] {
        background-image: linear-gradient(135deg, #537c82, #a8bdb3 58%, #efb582);
    }
    background-position: center;
    background-size: cover;
    border-radius: var(--radius);
    aspect-ratio: 1.65;
    img {
        object-fit: cover;
    }
    img[data-preview]:not([data-ready]) {
        opacity: 0;
    }
    @media (prefers-reduced-motion: no-preference) {
        img {
            transform: scale(var(--photo-scale, 1));
            transition:
                transform var(--reveal) var(--ease-photo),
                opacity var(--settle) var(--ease-photo);
        }
    }
    &[data-variant='featured'] {
        position: absolute;
        inset: 0;
        aspect-ratio: auto;
        z-index: -1;
        background: #262d2a;
        > div {
            opacity: 0.15;
        }
        @media (prefers-reduced-motion: no-preference) {
            animation: ${develop} var(--reveal) var(--ease-photo);
        }
        img {
            object-position: center 67%;
        }
        @supports (animation-timeline: view()) {
            @media (min-width: 961px) and (prefers-reduced-motion: no-preference) {
                animation:
                    ${develop} var(--reveal) var(--ease-photo),
                    ${drift} linear both;
                animation-timeline: auto, view();
                animation-range:
                    normal,
                    exit 0% exit 100%;
            }
        }
        @media (max-width: 700px) {
            height: 230px;
            mask-image: linear-gradient(black 55%, transparent);
            img {
                object-position: 68% 90%;
            }
        }
    }
    &[data-variant='list'] {
        @media (max-width: 960px) {
            aspect-ratio: 1.3;
        }
        @media (max-width: 700px) {
            aspect-ratio: 1;
            border-radius: var(--radius-small);
        }
    }
    &[data-variant='reader'] {
        aspect-ratio: auto;
        height: clamp(164px, 28vh, 236px);
        @media (max-width: 700px) {
            height: clamp(136px, 40vw, 190px);
            border-radius: 14px;
        }
    }
    &[data-variant='discussion'] {
        flex: none;
        width: 132px;
        aspect-ratio: 1.4;
        border-radius: var(--radius-small);
        @media (max-width: 700px) {
            width: 24%;
            aspect-ratio: 0.85;
        }
    }
`;
