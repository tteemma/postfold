'use client';
import { useTranslations } from 'next-intl';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../model/useTheme';
import './theme.css';
import * as S from './ThemeToggle.styles';

/** Переключает тему и сообщает текущее состояние через aria-pressed. */
export function ThemeToggle() {
    const t = useTranslations();
    const { dark, toggle } = useTheme();
    return (
        <S.Toggle variant='icon' aria-label={t('Header.darkTheme')} aria-pressed={dark} onClick={toggle}>
            <Moon className='moon' size={20} />
            <Sun className='sun' size={20} />
        </S.Toggle>
    );
}
