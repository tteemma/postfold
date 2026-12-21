import type { ReactNode } from 'react';
import type { Account } from '@/shared/contracts';

/** Содержимое, проходящее через корневую разметку и её провайдеры. */
export interface AppContentProps {
    /** Дерево страницы, включая передаваемые потоком серверные компоненты. */
    children: ReactNode;
}

/** Начальные данные общих провайдеров приложения. */
export interface AppProvidersProps extends AppContentProps {
    /** Публичный профиль текущего пользователя или null для гостя. */
    account: Account | null;
}
