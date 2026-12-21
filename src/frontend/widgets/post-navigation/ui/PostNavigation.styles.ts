import styled from '@emotion/styled';

export const Row = styled.nav`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 18px;
    div {
        display: flex;
        gap: 22px;
    }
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
        div {
            gap: 14px;
        }
        a {
            font-size: 14px;
            gap: 3px;
        }
    }
`;
