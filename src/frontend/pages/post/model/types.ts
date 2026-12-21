import type { ReactNode } from 'react';

/** Адрес статьи и её встроенного обсуждения. */
export interface PostPageProps {
    /** Положительный целый ID из проверенного сегмента адреса. */
    id: number;
}

/** Блок статьи, сохраняемый во время навигации. */
export interface ArticleSectionProps {
    /** Содержимое текущего поста под временной заглушкой. */
    children: ReactNode;
}
