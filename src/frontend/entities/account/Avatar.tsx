import type { Account } from '@/shared/contracts';

export function Avatar({ account, size = 40 }: { account: Pick<Account, 'name' | 'avatar'>; size?: number }) {
    return account.avatar ? (
        <img
            src={account.avatar}
            width={size}
            height={size}
            alt=''
            style={{ borderRadius: '50%', display: 'block', objectFit: 'cover' }}
        />
    ) : (
        <>{Array.from(account.name.trim())[0]?.toUpperCase() || '?'}</>
    );
}
