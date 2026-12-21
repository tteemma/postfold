'use client';

import { useEffect, useLayoutEffect, useState, useTransition, useRef, type SubmitEvent } from 'react';
import { useStore } from 'zustand';
import { CircleUserRound, X } from 'lucide-react';
import { authenticate } from '@/server/auth/actions';
import { Avatar, createAccountStore, AccountContext, useAccount } from '@/frontend/entities/account';
import { Button, TextField, Skeleton } from '@/frontend/shared/ui';
import type { AccountProviderProps, AccountFormProps } from '../model/types';
import { Profile } from './Profile';
import * as S from './Account.styles';

/** Открывает профиль текущего пользователя либо приглашает гостя войти. */
export function AccountButton() {
    const account = useAccount((state) => state.account);
    const openProfile = useAccount((state) => state.openProfile);
    return (
        <S.Trigger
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
        </S.Trigger>
    );
}

/** Управляет общим диалогом. Браузер перемещает фокус после монтирования содержимого. */
export function AccountProvider({ account, children }: AccountProviderProps) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [store] = useState(() => createAccountStore(account));
    const mode = useStore(store, (state) => state.mode);
    const close = useStore(store, (state) => state.close);
    useLayoutEffect(() => {
        store.getState().sync(account);
    }, [store, account]);
    useEffect(() => {
        if (mode) dialog.current?.showModal();
    }, [mode]);
    return (
        <AccountContext value={store}>
            {children}
            <S.Panel ref={dialog} aria-labelledby='account-title' onClose={close}>
                {mode === 'profile' && account ? (
                    <Profile key={account.id} account={account} close={() => dialog.current?.close()} />
                ) : (
                    mode && <AccountForm close={() => dialog.current?.close()} />
                )}
            </S.Panel>
        </AccountContext>
    );
}

function AccountForm({ close }: AccountFormProps) {
    const [register, setRegister] = useState(false);
    const [error, setError] = useState('');
    const [pending, start] = useTransition();
    const label = register ? 'Create account' : 'Sign in';

    function submit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setError('');
        start(async () => {
            try {
                const result = await authenticate({ error: '' }, form);
                if (result.error) return setError(result.error);
                close();
            } catch {
                setError('Couldn’t reach Postfold. Please try again.');
            }
        });
    }

    return (
        <form method='post' aria-busy={pending} onSubmit={submit}>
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
