import { AccountProvider } from '@/frontend/features/account';
import { getAccount } from '@/server/auth';
import './font/font.css';
import './_styles/base.css';
import '@/frontend/shared/motion/tokens.css';
import { EmotionRegistry } from './_providers/emotion-registry';
import { BookmarksProvider } from '@/frontend/features/bookmark-post';
import { DiscussionProvider } from '@/frontend/widgets/discussion';
import { FeedTransition } from './_providers/feed-transition';
import { NavigationProvider } from '@/frontend/shared/ui';
import { Header } from '@/frontend/widgets/header';

export const metadata = {
    title: 'Postfold',
    description: 'Browse posts and join the discussion.',
};

export default async function Layout({ children }: { children: React.ReactNode }) {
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
