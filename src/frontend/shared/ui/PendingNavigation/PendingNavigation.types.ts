import type { ReactNode } from 'react';

/** Контейнер общей навигации для ссылок и областей ожидания. */
export interface NavigationProviderProps {
    /** Поддерево, в котором доступна цель перехода. */
    children: ReactNode;
}

/** Адрес перехода, который ещё не завершил Next.js. */
export interface PendingNavigationProps {
    /** Строковый href либо pathname объекта URL. */
    href: string;
}

/** Общая цель перехода внутри одного дерева навигации. */
export interface NavigationState {
    /** null до истечения задержки и после завершения перехода. */
    href: string | null;
    /** Устанавливает цель или сбрасывает её при размонтировании. */
    report: (href: string | null) => void;
}
