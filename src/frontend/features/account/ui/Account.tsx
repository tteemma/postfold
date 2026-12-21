'use client';

import { useEffect, useState, useTransition, useRef, type ReactNode } from 'react';
import styled from '@emotion/styled';
import { CircleUserRound, X } from 'lucide-react';
import type { Account } from '@/shared/contracts';
import { Profile } from './Profile';
import { authenticate } from '@/server/auth/actions';
import { Avatar, AccountContext, useAccount } from '@/frontend/entities/account';
import { Button, TextField, Skeleton } from '@/frontend/shared/ui';

const Trigger = styled(Button)`
    font-weight: 600;
    font-size: 15px;
    white-space: nowrap;
    gap: 7px;
    min-height: 40px;
    border-radius: 24px;
    background: var(--ink);
    color: var(--paper);
    padding: 0 18px;
    svg {
        display: none;
    }
    &[data-avatar] {
        width: 40px;
        padding: 0;
    }
    @media (max-width: 700px) {
        width: 40px;
        padding: 0;
        span {
            display: none;
        }
        svg {
            display: block;
        }
    }
`;

const Panel = styled.dialog`
    width: min(410px, 92vw);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--paper);
    color: var(--ink);
    padding: clamp(20px, 5vw, 32px);
    overflow-wrap: anywhere;
    &::backdrop {
        background: #11131880;
    }
    form {
        display: grid;
        gap: 18px;
    }
    h2 {
        padding-right: 38px;
        letter-spacing: -0.035em;
        font-size: 26px;
    }
    button[aria-label='Close'] {
        position: absolute;
        right: 12px;
        top: 12px;
    }
    button[type='submit'] {
        width: 100%;
    }
    small {
        display: block;
        margin-top: 6px;
        color: var(--muted);
    }
    p {
        text-align: center;
        font-size: 14px;
        color: var(--muted);
    }
    p button {
        color: var(--ink);
        font-weight: 650;
        text-decoration: underline;
    }
    [role='alert'] {
        color: light-dark(#b12c25, #ff978f);
    }
`;

export function AccountButton() {
    const { account, openProfile } = useAccount();
    return (
        <Trigger
            variant='plain'
            aria-label={account ? `Account, ${account.name}` : 'Sign in'}
            aria-haspopup='dialog'
            onClick={openProfile}
            data-avatar={!!account || undefined}
        >
            {account ? (
                <Avatar account={account} />
            ) : (
                <>
                    <CircleUserRound size={22} />
                    <span>Sign in</span>
                </>
            )}
        </Trigger>
    );
}

export function AccountProvider({ account, children }: { account: Account | null; children: ReactNode }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [mode, setMode] = useState<'auth' | 'profile' | null>(null);
    useEffect(() => {
        if (mode) dialog.current?.showModal();
    }, [mode]);
    return (
        <AccountContext
            value={{
                account,
                openAuth: () => setMode('auth'),
                openProfile: () => setMode('profile'),
            }}
        >
            {children}
            <Panel ref={dialog} aria-labelledby='account-title' onClose={() => setMode(null)}>
                {mode === 'profile' && account ? (
                    <Profile key={account.id} account={account} close={() => dialog.current?.close()} />
                ) : (
                    mode && <AccountForm close={() => dialog.current?.close()} />
                )}
            </Panel>
        </AccountContext>
    );
}

function AccountForm({ close }: { close: () => void }) {
    const [register, setRegister] = useState(false);
    const [error, setError] = useState('');
    const [pending, start] = useTransition();
    const label = register ? 'Create account' : 'Sign in';
    return (
        <form
            method='post'
            aria-busy={pending}
            onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                setError('');
                start(async () => {
                    try {
                        const result = await authenticate({ error: '' }, data);
                        if (result.error) return setError(result.error);
                        close();
                    } catch {
                        setError('Couldn’t reach Postfold. Please try again.');
                    }
                });
            }}
        >
            <h2 id='account-title'>{label}</h2>
            <Button variant='icon' aria-label='Close' onClick={close}>
                <X size={20} />
            </Button>

            <input type='hidden' name='intent' value={register ? 'register' : 'login'} />
            {register && (
                <TextField
                    label='Name'
                    name='name'
                    autoComplete='nickname'
                    required
                    maxLength={60}
                    readOnly={pending}
                />
            )}
            <TextField
                label='Email'
                name='email'
                type='email'
                autoComplete='username'
                required
                maxLength={254}
                readOnly={pending}
            />
            <div>
                <TextField
                    label='Password'
                    name='password'
                    type='password'
                    autoComplete={register ? 'new-password' : 'current-password'}
                    required
                    minLength={register ? 15 : undefined}
                    maxLength={128}
                    readOnly={pending}
                    aria-describedby={register ? 'password-help' : undefined}
                />
                {register && <small id='password-help'>Use at least 15 characters.</small>}
            </div>

            {error && <p role='alert'>{error}</p>}
            <Button type='submit' disabled={pending} aria-label={label}>
                {pending ? <Skeleton width='100px' height='16px' /> : label}
            </Button>

            <p>
                {register ? 'Already registered?' : 'New to Postfold?'}{' '}
                <button
                    type='button'
                    disabled={pending}
                    onClick={() => {
                        setRegister(!register);
                        setError('');
                    }}
                >
                    {register ? 'Sign in' : 'Create account'}
                </button>
            </p>
        </form>
    );
}
