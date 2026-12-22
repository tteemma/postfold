import type { ReactNode } from 'react';

/** Адрес статьи и её встроенного обсуждения. */
export interface PostPageProps {
    /** Контекст закладок. Без него открыт общий каталог. */
    saved?: boolean;
    /** Положительный целый ID из проверенного сегмента адреса. */
    id: number;
}

/** Блок статьи, сохраняемый во время навигации. */
export interface ArticleSectionProps {
    /** Содержимое текущего поста под временной заглушкой. */
    children: ReactNode;
}
