import { createContext, useContext } from 'react';
import { useAccount } from '@/frontend/entities/account';
import type { Activity, ActivityState, ActivityContextValue, PostActivity } from './types';

const EMPTY_POST: PostActivity = { added: [], likes: {} };

/** Отсутствие провайдера отличается от пустой истории вкладки. */
export const ActivityContext = createContext<ActivityContextValue | null>(null);

/** Выбирает лайки зрителя и общие публикации только для запрошенного поста. */
export function useActivity(postId: number): ActivityState {
    const { account } = useAccount();
    const key = String(account?.id ?? 'guest');
    const context = useContext(ActivityContext);
    if (!context) throw new Error('Missing DiscussionProvider');
    const [byPost, setByPost] = context;
    function activity(post: PostActivity): Activity {
        return { added: post.added, liked: post.likes[key] ?? {} };
    }
    function update(change: (prev: Activity) => Activity) {
        setByPost((prev) => {
            const post = prev[postId] ?? EMPTY_POST;
            const next = change(activity(post));
            return {
                ...prev,
                [postId]: {
                    added: next.added,
                    likes: { ...post.likes, [key]: next.liked },
                },
            };
        });
    }
    return { activity: activity(byPost[postId] ?? EMPTY_POST), update };
}
