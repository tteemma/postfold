import styled from '@emotion/styled';
export { Toolbar, Cards } from './PostFeed.styles';

export const FeaturedPlaceholder = styled.div`
    min-height: clamp(400px, 35vw, 454px);
    display: grid;
    align-content: center;
    gap: 16px;
    background: var(--wash);
    padding: clamp(30px, 3vw, 42px) clamp(32px, 4.4vw, 64px);
    border-radius: 24px;
    > div {
        width: min(57%, 608px);
        display: grid;
        gap: 14px;
    }
    @media (max-width: 700px) {
        min-height: 460px;
        padding: 164px 24px 24px;
        > div {
            width: 100%;
        }
        border-radius: var(--radius);
    }
`;
