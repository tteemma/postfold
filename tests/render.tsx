import { render as renderReact, renderHook as renderReactHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { PropsWithChildren, ReactNode } from 'react';
import messages from '../src/app/_i18n/en.json';

/** Передаёт английский словарь при рендеринге тестового дерева. */
export function English({ children }: PropsWithChildren) {
    return (
        <NextIntlClientProvider locale='en' messages={messages} timeZone='UTC'>
            {children}
        </NextIntlClientProvider>
    );
}

/** Монтирует компонент с тем же словарём, что и английская версия сайта. */
export function render(ui: ReactNode) {
    return renderReact(ui, { wrapper: English });
}

/** Монтирует хук с английским словарём. */
export function renderHook<T>(hook: () => T) {
    return renderReactHook(hook, { wrapper: English });
}
