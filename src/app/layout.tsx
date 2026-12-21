import { getLocale, getTranslations } from 'next-intl/server';
import './font/font.css';
import './_styles/base.css';
import '@/frontend/shared/motion/tokens.css';
import { ThemeScript } from '@/frontend/features/switch-theme';
import { Header } from '@/frontend/widgets/header';
import { DiscussionProvider } from '@/frontend/widgets/discussion';
import { getAccount } from '@/server/auth';
import { AppProviders } from './_providers/AppProviders';
import { FeedTransition } from './_providers/FeedTransition';
import type { AppContentProps } from './_providers/types';

/** Описание страницы на языке текущего запроса. */
export async function generateMetadata() {
    const t = await getTranslations();
    return { title: 'Postfold', description: t('Common.description') };
}

/** Загружает публичную часть аккаунта и сохраняет состояние вкладки между страницами. */
export default async function Layout({ children }: AppContentProps) {
    const [account, locale] = await Promise.all([getAccount(), getLocale()]);
    return (
        <html lang={locale} suppressHydrationWarning>
            <head>
                <ThemeScript />
            </head>
            <body>
                <AppProviders account={account}>
                    <Header />
                    <main>
                        <DiscussionProvider>
                            <FeedTransition>{children}</FeedTransition>
                        </DiscussionProvider>
                    </main>
                </AppProviders>
            </body>
        </html>
    );
}
