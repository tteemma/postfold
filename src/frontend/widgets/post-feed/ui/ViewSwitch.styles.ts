import styled from '@emotion/styled';

export const Switch = styled.div`
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    background: var(--wash);
    border-radius: 13px;
    button {
        transition:
            color var(--fast),
            background-color var(--fast),
            box-shadow var(--fast);
        width: 41px;
        height: 36px;
        color: var(--muted);
        border-radius: 10px;
    }
    button[aria-pressed='true'] {
        background: var(--paper);
        color: var(--ink);
        box-shadow: var(--shadow-control);
    }
`;
