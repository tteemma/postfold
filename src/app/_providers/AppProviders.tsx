import { NextIntlClientProvider } from 'next-intl';
import { AccountProvider } from '@/frontend/features/account';
import { BookmarksProvider } from '@/frontend/features/bookmark-post';
import { NavigationProvider } from '@/frontend/shared/ui';
import { EmotionRegistry } from './EmotionRegistry';
import type { AppProvidersProps } from './types';

/** Общие провайдеры шапки и страницы сохраняют состояние при переходах. */
export function AppProviders({ account, children }: AppProvidersProps) {
    return (
        <NextIntlClientProvider>
            <EmotionRegistry>
                <BookmarksProvider account={account}>
                    <NavigationProvider>
                        <AccountProvider account={account}>{children}</AccountProvider>
                    </NavigationProvider>
                </BookmarksProvider>
            </EmotionRegistry>
        </NextIntlClientProvider>
    );
}
