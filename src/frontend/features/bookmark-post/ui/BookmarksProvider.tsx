'use client';

import { subscribe } from '@/frontend/shared/sync';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { useStore } from 'zustand';
import { accountBookmarks } from '../model/remote';
import * as S from './BookmarkNotice.styles';
import { readBookmarks, subscribeToBookmarks } from '../lib/storage';
import type { BookmarksProviderProps } from '../model/types';
import { BookmarksContext, createBookmarksStore } from '../model/useBookmarks';
import { BookmarkNotice } from './BookmarkNotice';

/** Читает сохранённые посты после гидратации и применяет изменения из соседних вкладок. */
export function BookmarksProvider({ children, account }: BookmarksProviderProps) {
    const t = useTranslations();
    const id = account?.id;
    const remote = useMemo(() => (id ? accountBookmarks(id) : null), [id]);
    const [guest] = useState(createBookmarksStore);
    const store = remote?.store ?? guest;
    const [offer, setOffer] = useState<number>();
    const [busy, setBusy] = useState(false);
    const preference = 'postfold-import-' + id;
    function dismissOffer(remember: boolean) {
        setOffer(undefined);
        try {
            if (remember) localStorage.setItem(preference, 'no');
            else sessionStorage.setItem(preference, 'later');
        } catch {
            return;
        }
    }
    async function accept() {
        if (!remote) return;
        setBusy(true);
        try {
            if (await remote.request(readBookmarks())) dismissOffer(true);
        } catch {
            store.setState({ error: 'Bookmarks.readFailed' });
        } finally {
            setBusy(false);
        }
    }
    const error = useStore(store, (state) => state.error);
    const dismiss = useStore(store, (state) => state.dismiss);
    useEffect(() => {
        const { sync } = store.getState();
        sync();
        const stop = id ? subscribe('bookmarks', sync) : subscribeToBookmarks(sync);
        window.addEventListener('focus', sync);

        if (id) {
            try {
                if (readBookmarks().length && !localStorage.getItem(preference) && !sessionStorage.getItem(preference))
                    queueMicrotask(() => setOffer(id));
            } catch {
                store.setState({ error: 'Bookmarks.readFailed' });
            }
        }
        return () => {
            stop();
            window.removeEventListener('focus', sync);
        };
    }, [store, id, preference]);
    return (
        <BookmarksContext value={store}>
            {children}
            {account && offer === id && !error && (
                <S.Alert role='region' aria-label={t('Bookmarks.import')}>
                    {t('Bookmarks.offer', { name: account.name, id: account.id })}
                    <button disabled={busy} onClick={accept}>
                        {t('Bookmarks.import')}
                    </button>
                    <button disabled={busy} onClick={() => dismissOffer(false)}>
                        {t('Bookmarks.later')}
                    </button>
                    <button disabled={busy} onClick={() => dismissOffer(true)}>
                        {t('Bookmarks.decline')}
                    </button>
                </S.Alert>
            )}
            {error && <BookmarkNotice message={t(error)} dismiss={dismiss} />}
        </BookmarksContext>
    );
}
