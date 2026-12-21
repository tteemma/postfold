import styled from '@emotion/styled';

export const Footer = styled.div`
    margin: 36px auto 0;
    color: var(--muted);
    text-align: center;
    overflow-anchor: none;
    button {
        margin: 18px auto 0;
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
    }
    @media (max-width: 700px) {
        margin: 28px 0 18px;
    }
    .saved-feed & {
        margin-top: 12px;
    }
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
