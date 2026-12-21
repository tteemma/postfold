import styled from '@emotion/styled';

export const Panel = styled.form`
    @media (prefers-reduced-motion: no-preference) {
        animation: pf-enter var(--fast) var(--ease-out);
    }
    display: grid;
    gap: 14px;
    background: var(--wash);
    border-radius: 14px;
    padding: 16px;
    margin-bottom: 18px;
    label,
    button {
        font-size: var(--label);
        font-weight: 550;
    }
    div,
    div label {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
    }
    div {
        gap: 16px;
    }
    select {
        margin-left: 12px;
        padding: 8px;
        color: var(--ink);
        background: var(--paper);
        border: 1px solid var(--field-border);
        border-radius: 8px;
        font: inherit;
    }
    input[type='checkbox'] {
        width: 17px;
        height: 17px;
        margin: 0;
        accent-color: var(--accent);
    }
`;
