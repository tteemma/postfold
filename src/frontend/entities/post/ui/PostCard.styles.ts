import styled from '@emotion/styled';

export const Card = styled.div`
    position: relative;
    min-width: 0;
    a {
        display: block;
        border-radius: var(--radius);
    }
    @media (prefers-reduced-motion: no-preference) {
        a {
            transition: transform var(--fast) var(--ease-out);
        }
        a:active {
            transform: scale(0.99);
        }
    }
    > button {
        position: absolute;
        top: 14px;
        right: 14px;
    }
    .copy p,
    h2 {
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
    }
    .copy p[aria-busy='true'] {
        position: relative;
        color: transparent;
        > span {
            position: absolute;
            inset: 0;
            opacity: 0.72;
        }
    }
    .copy p {
        color: var(--muted);
        margin-top: 10px;
        line-height: 1.55;
    }
    h2:first-letter,
    .copy p:first-letter {
        text-transform: uppercase;
    }
    h2 {
        font-size: clamp(22px, 1.9vw, 26px);
        line-height: 1.19;
        font-weight: 650;
        letter-spacing: -0.03em;
    }
    &[aria-hidden] .copy {
        display: grid;
        gap: 10px;
    }
    &.grid .copy {
        padding: 19px 2px 0;
    }
    &.list {
        .card-body {
            display: grid;
            grid-template-columns: 22% 1fr;
            align-items: center;
            gap: 30px;
            padding-right: 68px;
        }
        > button {
            background: var(--wash);
            color: var(--ink);
            box-shadow: none;
            right: 0;
            top: 0;
        }
    }
    &.featured {
        --radius: 24px;
        a {
            position: relative;
            isolation: isolate;
            overflow: hidden;
            color: white;
            background: #212626;
            display: flex;
            align-items: center;
            min-height: clamp(400px, 35vw, 454px);
            padding: clamp(30px, 3vw, 42px) clamp(32px, 4.4vw, 64px);
        }
        a:after {
            position: absolute;
            inset: 0;
            aspect-ratio: auto;
            z-index: -1;
            content: '';
            background: linear-gradient(
                90deg,
                rgba(7, 14, 16, 0.83),
                rgba(10, 15, 17, 0.57) 40%,
                rgba(10, 15, 17, 0.02) 74%
            );
        }
        .copy {
            width: min(57%, 608px);
        }
        .feature-label {
            display: flex;
            align-items: center;
            font-size: 15px;
            font-weight: 550;
            gap: 9px;
            margin-bottom: 20px;
        }
        .feature-label svg {
            color: #ff9663;
        }
        h1 {
            font-size: clamp(32px, 3.45vw, 46px);
            letter-spacing: -0.039em;
            font-weight: 650;
            line-height: 1.07;
            text-wrap: balance;
        }
        p {
            max-width: 490px;
            color: #ffffffe6;
            font-size: 17px;
            margin-top: 17px;
        }
        > button {
            top: 24px;
            right: 24px;
            width: 46px;
            height: 46px;
        }
        .read {
            background: white;
            color: #1b1b1b;
            margin-top: 28px;
        }
    }
    @media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) {
        .read svg {
            transition: transform var(--settle) var(--ease-out);
        }
        a:hover {
            --photo-scale: 1.035;
        }
        h2 {
            transition: color var(--fast);
        }
        a:hover h2 {
            color: color-mix(in srgb, var(--ink) 76%, var(--accent));
        }
        a:hover .read svg {
            transform: translateX(3px);
        }
    }
    @media (max-width: 960px) {
        &.featured .copy {
            width: 63%;
        }
        &.list .card-body {
            grid-template-columns: 27% 1fr;
            gap: 20px;
            padding-right: 54px;
        }
    }
    @media (max-width: 700px) {
        &.grid .copy {
            padding-top: 16px;
        }
        &.list {
            .card-body {
                grid-template-columns: 27% minmax(0, 1fr);
                gap: 12px;
                padding-right: 45px;
            }
            h2 {
                font-size: 18px;
            }
            p {
                font-size: 14px;
                margin-top: 5px;
                -webkit-line-clamp: 1;
            }
        }
        &.featured {
            --radius: 18px;
            a {
                padding: 24px;
                background: #111918;
                min-height: auto;
            }
            .copy {
                width: 100%;
                padding-top: 154px;
            }
            a:after {
                display: none;
            }
            h1 {
                font-size: clamp(27px, 6.8vw, 36px);
                text-wrap: pretty;
            }
            .feature-label {
                margin-bottom: 12px;
                font-size: 14px;
            }
            p {
                font-size: 15px;
                margin-top: 12px;
            }
            > button {
                width: 40px;
                height: 40px;
                top: 14px;
                right: 14px;
            }
            .read {
                margin-top: 20px;
                min-height: 42px;
            }
        }
    }
    @media (max-width: 374px) {
        &.featured a {
            padding: 20px;
        }
    }
`;
