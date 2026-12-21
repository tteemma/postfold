'use client';

import { createContext, useContext } from 'react';
import { createStore, useStore, type StoreApi } from 'zustand';
import type { AccountState } from './types';

/** Начальный профиль одинаков для серверной разметки и гидратации конкретного дерева. */
export function createAccountStore(account: AccountState['account']) {
    return createStore<AccountState>((set) => ({
        account,
        mode: null,
        sync: (account) => set({ account }),
        openAuth: () => set({ mode: 'auth' }),
        openProfile: () => set({ mode: 'profile' }),
        close: () => set({ mode: null }),
    }));
}

/** null вне провайдера отличается от гостя внутри него. */
export const AccountContext = createContext<StoreApi<AccountState> | null>(null);

/** Подписывает компонент на выбранную часть профиля или диалога. */
export function useAccount<T>(selector: (state: AccountState) => T): T {
    const store = useContext(AccountContext);
    if (!store) throw new Error('Missing AccountProvider');
    return useStore(store, selector);
}
