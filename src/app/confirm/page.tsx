'use client';
import { announce } from '@/frontend/shared/sync';
import * as S from './Confirm.styles';
import { useEffect, useRef, useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { confirmRegistration } from '@/server/auth/actions';
import { Button, TextField } from '@/frontend/shared/ui';

/** Фрагмент не попадает в HTTP-запрос. GET и открытие страницы не расходуют заявку. */
export default function Confirm() {
    const token = useRef('');
    const t = useTranslations();
    const [error, setError] = useState('');
    const [pending, start] = useTransition();
    useEffect(() => {
        if (location.hash) {
            token.current = new URLSearchParams(location.hash.slice(1)).get('confirm') ?? '';
            history.replaceState(history.state, '', location.pathname);
        }
    }, []);
    return (
        <S.Form
            method='post'
            onSubmit={(event) => {
                event.preventDefault();
                const password = String(new FormData(event.currentTarget).get('password'));
                start(async () => {
                    try {
                        const message = await confirmRegistration(token.current, password);
                        if (message) setError(message);
                        else {
                            announce('session');
                            location.replace('/');
                        }
                    } catch {
                        setError(t('Account.offline'));
                    }
                });
            }}
        >
            <h1>{t('Account.confirm')}</h1>
            <TextField
                name='password'
                type='password'
                label={t('Account.password')}
                autoComplete='current-password'
                required
                minLength={15}
                maxLength={128}
            />
            {error && <p role='alert'>{error}</p>}
            <Button disabled={pending} type='submit'>
                {t('Account.confirm')}
            </Button>
        </S.Form>
    );
}
