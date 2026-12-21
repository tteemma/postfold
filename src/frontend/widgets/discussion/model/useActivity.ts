import { createContext, useContext } from 'react';
import { createStore, useStore, type StoreApi } from 'zustand';
import { useAccount } from '@/frontend/entities/account';
import type { Activity, ActivityState, DiscussionStateStore, PostActivity } from './types';

const EMPTY_POST: PostActivity = { added: [], likes: {} };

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
    return { activity: activity(post, viewer), update: (change) => update(postId, viewer, change) };
}
