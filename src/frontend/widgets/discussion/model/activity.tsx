'use client';

import { createContext, useContext, useState, type ReactNode, type Dispatch, type SetStateAction } from 'react';
import { useAccount } from '@/frontend/entities/account';
import type { Activity } from './threads';

type ByPost = Record<number, { added: Activity['added']; likes: Record<string, Activity['liked']> }>;
const empty: ByPost[number] = { added: [], likes: {} };
const Context = createContext<[ByPost, Dispatch<SetStateAction<ByPost>>] | null>(null);

export function DiscussionProvider({ children }: { children: ReactNode }) {
    const state = useState<ByPost>({});
    return <Context.Provider value={state}>{children}</Context.Provider>;
}

export function useActivity(postId: number) {
    const { account } = useAccount();
    const key = String(account?.id ?? 'guest');
    const context = useContext(Context);
    if (!context) throw new Error('Missing DiscussionProvider');
    const [byPost, setByPost] = context;
    function activity(post: ByPost[number]): Activity {
        return { added: post.added, liked: post.likes[key] ?? {} };
    }
    function update(change: (prev: Activity) => Activity) {
        setByPost((prev) => {
            const post = prev[postId] ?? empty;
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
    return { activity: activity(byPost[postId] ?? empty), update };
}
