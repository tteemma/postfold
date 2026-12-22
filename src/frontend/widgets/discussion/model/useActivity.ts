import { announce, subscribe } from '@/frontend/shared/sync';
import { reactions } from '@/server/comments/actions';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createStore, useStore, type StoreApi } from 'zustand';
import { useAccount } from '@/frontend/entities/account';
import { EMPTY_POST } from './const';
import type { Activity, ActivityState, DiscussionStateStore, PostActivity } from './types';

function activity(post: PostActivity, viewer: string): Activity {
    return { added: post.added, liked: post.likes[viewer] ?? {} };
}

/** Создаёт историю публикаций и персональных лайков одного дерева. */
export function createDiscussionStore() {
    return createStore<DiscussionStateStore>((set) => ({
        byPost: {},
        update(postId, viewer, change) {
            set(({ byPost }) => {
                const post = byPost[postId] ?? EMPTY_POST;
                const next = change(activity(post, viewer));
                return {
                    byPost: {
                        ...byPost,
                        [postId]: { added: next.added, likes: { ...post.likes, [viewer]: next.liked } },
                    },
                };
            });
        },
    }));
}

/** Отсутствие провайдера отличается от пустой истории вкладки. */
export const ActivityContext = createContext<StoreApi<DiscussionStateStore> | null>(null);

/** Выбирает лайки зрителя и общие публикации только для запрошенного поста. */
export function useActivity(postId: number): ActivityState {
    const viewer = useAccount((state) => String(state.account?.id ?? 'guest'));
    const store = useContext(ActivityContext);
    if (!store) throw new Error('Missing DiscussionProvider');
    const post = useStore(store, (state) => state.byPost[postId] ?? EMPTY_POST);
    const update = useStore(store, (state) => state.update);
    const [counts, setCounts] = useState<Record<string, number>>({});
    const remote = useMemo(() => reactionQueue(viewer, postId, update, setCounts), [viewer, postId, update]);
    useEffect(() => remote?.subscribe(), [remote]);
    return {
        counts: remote ? counts : {},
        save: remote?.request,
        activity: activity(post, viewer),
        update: (change) => update(postId, viewer, change),
    };
}

function reactionQueue(
    viewer: string,
    postId: number,
    update: DiscussionStateStore['update'],
    setCounts: (value: Record<string, number>) => void,
) {
    if (viewer === 'guest') return;
    let queue = Promise.resolve();
    let version = 0;
    let confirmed: Activity['liked'] = {};
    let active = false;
    function request(key?: string, value?: boolean) {
        const revision = ++version;
        queue = queue.then(async () => {
            try {
                const data: Awaited<ReturnType<typeof reactions>> = key
                    ? await reactions(Number(viewer), postId, key, value)
                    : await (await fetch('/api/activity?account=' + viewer + '&post=' + postId)).json();
                if (!data) {
                    if (key) throw Error();
                    confirmed = {};
                    if (active && revision === version) setCounts({});
                } else {
                    confirmed = data.liked;
                    if (active && revision === version) setCounts(data.totals);
                }
                if (key) announce(`reactions-${postId}`);
            } catch {
                if (!key) return;
            }
            if (active && revision === version) update(postId, viewer, (prev) => ({ ...prev, liked: confirmed }));
        });
    }
    return {
        request,
        subscribe() {
            active = true;
            const focus = () => request();
            const stop = subscribe(`reactions-${postId}`, focus);
            focus();
            window.addEventListener('focus', focus);

            return () => {
                active = false;
                window.removeEventListener('focus', focus);
                stop();
            };
        },
    };
}
