import styled from '@emotion/styled';

export const Bar = styled.header`
    border-bottom: 1px solid var(--line);
    @media (prefers-reduced-motion: no-preference) {
        animation: pf-enter var(--settle) var(--ease-out);
        a[aria-current]:after {
            animation: pf-unfold var(--settle) var(--ease-out);
        }
    }
    nav,
    a {
        display: flex;
        align-items: center;
    }
    nav {
        width: var(--content-width);
        margin: auto;
        height: 80px;
        gap: 34px;
        font-weight: 500;
    }
    a {
        position: relative;
        gap: 8px;
        height: 100%;
        color: var(--muted);
    }
    .brand {
        color: var(--ink);
        margin-right: auto;
        font-weight: 810;
        letter-spacing: -1.4px;
        font-size: 29px;
        gap: 9px;
    }
    .brand svg {
        color: var(--accent);
    }
    a[aria-current],
    a:hover {
        color: var(--ink);
    }
    a[aria-current]:after {
        content: '';
        position: absolute;
        inset: auto 0 -1px;
        height: 3px;
        background: var(--accent);
        border-radius: 3px;
    }
    @media (max-width: 700px) {
        nav {
            height: 68px;
            gap: 12px;
            font-size: 14px;
        }
        .brand {
            font-size: 24px;
            gap: 6px;
        }
        .brand svg {
            width: 29px;
        }
        a:not(.brand) svg {
            display: none;
        }
    }
    @media (max-width: 430px) {
        nav {
            gap: 9px;
        }
        .brand {
            font-size: 21px;
        }
        .brand svg {
            width: 24px;
        }
    }
    @media (max-width: 359px) {
        .brand {
            font-size: 0;
            gap: 0;
        }
    }
`;
