import styled from '@emotion/styled';
import { keyframes } from '@emotion/react';
import { Button } from '@/frontend/shared/ui';

const mark = keyframes`
  from { transform: translateY(-3px) scale(.92); }
  60% { transform: translateY(1px) scale(1.06); }
  to { transform: none; }
`;
const unmark = keyframes`
  from { transform: scale(.88); opacity: .6; }
  to { transform: none; opacity: 1; }
`;

export const Save = styled(Button)`
    background: #fffffff5;
    color: #1c1d1f;
    box-shadow: 0 1px 6px #18252c15;
    &[aria-pressed='true'] {
        background: var(--ink);
        color: var(--paper);
    }
    &[data-label] {
        min-height: var(--control-size);
        border-radius: 32px;
        font-size: var(--label);
        font-weight: 550;
        gap: 8px;
        padding: 0 17px;
        background: var(--wash);
        color: var(--ink);
        border: 1px solid var(--line);
        box-shadow: none;
    }
    &[data-label][aria-pressed='true'] svg {
        color: var(--accent);
    }
    @media (prefers-reduced-motion: no-preference) {
        &[data-action='save'][aria-pressed='true'] svg {
            animation: ${mark} var(--settle) var(--ease-out);
        }
        &[data-action='remove'][aria-pressed='false'] svg {
            animation: ${unmark} var(--fast) var(--ease-out);
        }
    }
    @media (hover: hover) and (prefers-reduced-motion: no-preference) {
        &:hover {
            transform: translateY(-2px);
        }
    }
`;
