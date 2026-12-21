import styled from '@emotion/styled';

export const Photo = styled.div`
    display: flex;
    gap: 18px;
    align-items: center;
    > div:first-of-type {
        display: grid;
        place-items: center;
        width: 80px;
        height: 80px;
        flex: none;
        border-radius: 50%;
        background: var(--ink);
        color: var(--paper);
        font-size: 30px;
        font-weight: 650;
    }
    button {
        font-size: 14px;
        font-weight: 600;
        min-height: 34px;
    }
    button:hover {
        text-decoration: underline;
    }
    button + button {
        color: var(--muted);
    }
`;
