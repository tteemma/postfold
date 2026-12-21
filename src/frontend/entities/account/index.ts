'use client';

import { createContext, useContext } from 'react';
import type { Account } from '@/shared/contracts';

export const AccountContext = createContext<{
    account: Account | null;
    openAuth: () => void;
    openProfile: () => void;
} | null>(null);

export function useAccount() {
    const value = useContext(AccountContext);
    if (!value) throw new Error('Missing AccountProvider');
    return value;
}
export { Avatar } from './Avatar';
