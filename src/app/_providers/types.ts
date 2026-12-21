import type { ReactNode } from 'react';

/** Содержимое, проходящее через корневую разметку и её провайдеры. */
export interface AppContentProps {
    /** Дерево страницы, включая передаваемые потоком серверные компоненты. */
    children: ReactNode;
}
