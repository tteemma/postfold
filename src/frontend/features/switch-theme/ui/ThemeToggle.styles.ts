import styled from '@emotion/styled';
import { Button } from '@/frontend/shared/ui';

export const Toggle = styled(Button)`
    border: 1px solid var(--line);
    &:hover {
        background: var(--wash);
    }
    display: grid;
    svg {
        grid-area: 1 / 1;
        @media (prefers-reduced-motion: no-preference) {
            transition:
                opacity var(--fast) var(--ease-out),
                transform var(--settle) var(--ease-out);
        }
    }
    .sun,
    [data-theme='dark'] & .moon {
        opacity: 0;
        @media (prefers-reduced-motion: no-preference) {
            transform: rotate(-35deg) scale(0.82);
        }
    }
    [data-theme='dark'] & .sun {
        opacity: 1;
        transform: none;
    }
    @media (max-width: 700px) {
        width: 38px;
        height: 38px;
    }
`;
