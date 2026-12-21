'use client';
import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import './theme.css';
import * as S from './ThemeToggle.styles';

function subscribe(notify: () => void) {
    const observer = new MutationObserver(notify);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
}

/**
 * Сверяет состояние кнопки с темой документа после гидратации.
 * При недоступном localStorage выбор действует до перезагрузки страницы.
 */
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
        <S.Toggle variant='icon' aria-label='Dark theme' aria-pressed={dark} onClick={toggle}>
            <Moon className='moon' size={20} />
            <Sun className='sun' size={20} />
        </S.Toggle>
    );
}
