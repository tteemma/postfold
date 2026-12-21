'use client';
import { createContext, useContext } from 'react';
import type { AccountContextValue } from './types';

/** null вне провайдера отличается от гостя внутри него. */
export const AccountContext = createContext<AccountContextValue | null>(null);

/** Предоставляет профиль и действия диалога только внутри AccountProvider. */
export function useAccount(): AccountContextValue {
    const value = useContext(AccountContext);
    if (!value) throw new Error('Missing AccountProvider');
    return value;
}
