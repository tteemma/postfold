import styled from '@emotion/styled';
export { Bar } from './CommentControls.styles';

export const Loading = styled.div`
    animation: pf-delayed 120ms step-end;
    display: flow-root;
`;

export const Count = styled.div`
    margin-right: 12px;
    @media (max-width: 660px) {
        width: 100%;
        margin: 0 0 6px;
    }
`;

export const Author = styled.div`
    display: flex;
    align-items: center;
    gap: 14px;
`;

export const Identity = styled.div`
    display: grid;
    gap: 8px;
    width: min(54%, 230px);
`;

export const Entry = styled.div`
    padding: 10px 0 16px;
`;

export const Body = styled.div`
    margin: -10px 0 0 54px;
    display: grid;
    gap: 12px;
`;
