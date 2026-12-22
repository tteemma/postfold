import styled from '@emotion/styled';

export const Row = styled.form`
    width: 100%;
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr);
    gap: 14px;
    align-items: start;
    margin-bottom: 16px;
    &[aria-hidden] {
        align-items: center;
    }
`;
export const Guest = Row.withComponent('button');
export const Avatar = styled.span`
    display: grid;
    place-items: center;
    height: 40px;
    border-radius: 50%;
    background: var(--wash);
    text-transform: uppercase;
    font-weight: 600;
    &[data-member] {
        background: var(--ink);
        color: var(--paper);
    }
`;
export const Prompt = styled.span`
    text-align: left;
    color: var(--muted);
    padding: 4px 0;
    border-bottom: 1px solid var(--field-border);
`;
export const Input = styled.textarea`
    display: block;
    padding: 4px 0;
    background: none;
    border: none;
    border-radius: 0;
    border-bottom: 1px solid var(--field-border);
    width: 100%;
    field-sizing: content;
    max-height: 40vh;
    resize: vertical;
    @supports (field-sizing: content) {
        resize: none;
    }
    &::placeholder {
        color: var(--muted);
    }
    &:focus {
        outline: none;
        border-color: var(--ink);
        box-shadow: 0 1px var(--ink);
    }
`;
export const Actions = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 8px;
    flex-wrap: wrap;
    button {
        min-height: 38px;
        font-size: 14px;
        border-radius: 40px;
        font-weight: 600;
    }
    button:first-of-type {
        margin-right: auto;
    }
    button[type='submit'] {
        position: relative;
        padding: 0 16px;
        &:disabled {
            background: var(--wash);
            color: var(--muted);
            opacity: 1;
        }
        &:disabled:not([aria-busy='true']) {
            cursor: default;
        }
    }
    button[type='button']:hover {
        background: var(--wash);
    }
    button:nth-of-type(2) {
        padding: 0 10px;
    }
    @media (max-width: 400px) {
        gap: 3px;
        button[type='submit'],
        button:nth-of-type(2) {
            padding: 0 8px;
        }
    }
`;
export const Palette = styled.div`
    display: flex;
    flex-wrap: wrap;
    button:hover {
        background: var(--wash);
    }
`;
export const Pending = styled.span`
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--paper);
    animation: pf-delayed 120ms step-end;
`;
export const Message = styled.div`
    color: var(--muted);
    font-size: 14px;
`;

export const Suggestions = styled.div`
    display: grid;
    margin-top: 6px;
    padding: 4px;
    border: 1px solid var(--line);
    border-radius: 12px;
    button {
        justify-content: flex-start;
        padding: 8px 12px;
        min-width: 0;
        overflow-wrap: anywhere;
        text-align: left;
        border-radius: 8px;
        font-weight: 600;
    }
    button[data-active='true'],
    button:hover {
        background: var(--wash);
    }
`;
