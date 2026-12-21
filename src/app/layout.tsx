import type { AppContentProps } from './_providers/types';
import { AccountProvider } from '@/frontend/features/account';
import { getAccount } from '@/server/auth';
import './font/font.css';
import './_styles/base.css';
import '@/frontend/shared/motion/tokens.css';
import { EmotionRegistry } from './_providers/EmotionRegistry';
import { BookmarksProvider } from '@/frontend/features/bookmark-post';
import { DiscussionProvider } from '@/frontend/widgets/discussion';
import { FeedTransition } from './_providers/FeedTransition';
import { NavigationProvider } from '@/frontend/shared/ui';
import { Header } from '@/frontend/widgets/header';

export const metadata = {
    title: 'Postfold',
    description: 'Browse posts and join the discussion.',
};

/** Загружает публичную часть аккаунта и сохраняет состояние вкладки между страницами. */
export default async function Layout({ children }: AppContentProps) {
    const account = await getAccount();
    return (
        <html lang='en' suppressHydrationWarning>
            <head>
                <script
                    dangerouslySetInnerHTML={{
                        __html: "try { if (localStorage.getItem('postfold-theme') === 'dark') document.documentElement.dataset.theme = 'dark' } catch {}",
                    }}
                />
            </head>
            <body>
                <EmotionRegistry>
                    <BookmarksProvider>
                        <NavigationProvider>
                            <AccountProvider account={account}>
                                <Header />
                                <main>
                                    <DiscussionProvider>
                                        <FeedTransition>{children}</FeedTransition>
                                    </DiscussionProvider>
                                </main>
                            </AccountProvider>
                        </NavigationProvider>
                    </BookmarksProvider>
                </EmotionRegistry>
            </body>
        </html>
    );
}
