'use client';
import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';

import './theme.css';
import styled from '@emotion/styled';
import { Button } from '@/frontend/shared/ui';
const Toggle = styled(Button)`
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

function subscribe(notify: () => void) {
    const observer = new MutationObserver(notify);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
}

export function ThemeToggle() {
    const dark = useSyncExternalStore(
        subscribe,
        () => document.documentElement.dataset.theme === 'dark',
        () => false,
    );
    function toggle() {
        const root = document.documentElement;
        const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        root.dataset.themeTransition = '';
        root.dataset.theme = next;
        try {
            localStorage.setItem('postfold-theme', next);
        } catch {}
    }
    return (
        <Toggle variant='icon' aria-label='Dark theme' aria-pressed={dark} onClick={toggle}>
            <Moon className='moon' size={20} />
            <Sun className='sun' size={20} />
        </Toggle>
    );
}
