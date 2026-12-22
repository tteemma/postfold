import * as Dropdown from '@radix-ui/react-dropdown-menu';
import styled from '@emotion/styled';

export const Responses = styled.div`
    margin: 4px 0 0 54px;
    > div:first-of-type {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
    }
    > div:first-of-type button {
        font-weight: 600;
        gap: 6px;
        font-size: 14px;
        padding: 0 6px;
        min-height: 36px;
        border-radius: 10px;
    }
    > div:first-of-type button:hover {
        background: var(--wash);
    }
    button[aria-pressed='true'] svg {
        color: var(--accent);
    }
    @media (prefers-reduced-motion: no-preference) {
        button[aria-expanded] svg {
            transition: transform var(--fast) var(--ease-out);
        }
    }
    button[aria-expanded='true'] svg {
        transform: rotate(180deg);
    }
    section {
        padding: 18px 0 0;
    }
    form {
        margin-top: 10px;
    }
    @media (max-width: 700px) {
        margin-left: 48px;
        > form {
            margin-left: -48px;
            width: calc(100% + 48px);
        }
        section {
            margin-left: -12px;
        }
    }
`;

export const Menu = styled(Dropdown.Content)`
    z-index: 20;
    min-width: 154px;
    padding: 5px;
    background: var(--paper);
    color: var(--ink);
    box-shadow: 0 6px 24px #0002;
    border: 1px solid var(--line);
    border-radius: 12px;
    [role='menuitem'] {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 40px;
        padding: 0 12px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 14px;
        &[data-highlighted] {
            background: var(--wash);
            outline: none;
        }
    }
`;
