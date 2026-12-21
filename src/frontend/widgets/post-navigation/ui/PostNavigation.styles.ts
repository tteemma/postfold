import styled from '@emotion/styled';

export const Row = styled.nav`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 18px;
    a {
        display: flex;
        align-items: center;
        gap: 6px;
        color: var(--muted);
        font-size: 15px;
        font-weight: 500;
        min-height: 42px;
    }
    a:hover {
        color: var(--ink);
    }
    @media (max-width: 480px) {
        margin-bottom: 12px;
        a {
            font-size: 14px;
            gap: 3px;
        }
    }
`;

export const Frame = styled.div`
    position: relative;
    a {
        position: absolute;
        top: 50%;
        translate: 0 -50%;
        display: grid;
        place-items: center;
        width: 58px;
        aspect-ratio: 1;
        border-radius: 50%;
        background: var(--wash);
        color: var(--ink);
    }
    a[rel='prev'] {
        right: calc(100% + 24px);
    }
    a[rel='next'] {
        left: calc(100% + 24px);
    }
    @media (max-width: 1030px) {
        a {
            width: clamp(44px, 6vw, 54px);
            background: rgb(255 255 255 / 92%);
            color: #191a1c;
            box-shadow: var(--shadow-control);
        }
        svg {
            width: 26px;
        }
        a[rel='prev'] {
            right: auto;
            left: 12px;
        }
        a[rel='next'] {
            left: auto;
            right: 12px;
        }
    }
    @media (hover: hover) {
        a:hover {
            background: var(--ink);
            color: var(--paper);
        }
    }
    a:active {
        scale: var(--press);
    }
    @media (prefers-reduced-motion: no-preference) {
        a {
            transition:
                background-color var(--fast),
                color var(--fast),
                scale var(--fast);
        }
    }
`;
