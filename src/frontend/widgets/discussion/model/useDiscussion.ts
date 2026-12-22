import { commentsUrl } from '@/frontend/shared/lib/routes';
import { useState } from 'react';
import { useAccount } from '@/frontend/entities/account';
import type { CommentData } from '@/shared/contracts';
import { useActivity } from './useActivity';
import { threadsFor, sortedThreads, matches } from './threads';
import type { DiscussionProps, DiscussionState, Sort, Filters } from './types';

/**
 * Считает комментарии вместе с ответами до фильтрации, а совпадения — по корням.
 * Скрытые ветки остаются в списке, чтобы не потерять открытый черновик при смене фильтров.
 */
export function useDiscussion({ id, comments, compact, saved }: DiscussionProps): DiscussionState {
    const account = useAccount((state) => state.account);
    const { activity, update, counts, save } = useActivity(id);
    const [published, setPublished] = useState<CommentData>();
    const [sort, setSort] = useState<Sort>('top');
    // Реакция обновляет кнопку сразу, но не перемещает ветку во время чтения.
    const [rankedLikes, setRankedLikes] = useState(activity.liked);
    const [filters, setFilters] = useState<Filters>({});

    const threads = threadsFor(comments, activity, account);
    for (const thread of threads) thread.total = counts[thread.key];
    const visible = new Set(threads.filter((thread) => matches(thread, filters)));
    const count = threads.reduce((sum, thread) => sum + 1 + thread.replies.length, 0);

    function add(comment: CommentData) {
        update((prev) => ({ ...prev, added: [...prev.added.filter((entry) => entry.id !== comment.id), comment] }));
    }

    function clearFilters() {
        setFilters({});
    }

    function clearPublished() {
        setPublished(undefined);
    }

    function publish(comment: CommentData) {
        add(comment);
        setPublished(comment);
        clearFilters();
        setSort('newest');
    }

    function reply(comment: CommentData) {
        setPublished(comment);
        add(comment);
        if (filters.replies === 'without') clearFilters();
    }

    function toggleLike(key: string) {
        save?.(key, !activity.liked[key]);
        update((prev) => ({
            ...prev,
            liked: { ...prev.liked, [key]: !prev.liked[key] },
        }));
    }

    return {
        likedReplies: activity.liked,
        replyCounts: counts,
        controls: {
            count,
            linkTo: compact ? commentsUrl(id, saved) : undefined,
            sort,
            filters,
            onSort(next) {
                if (next === 'top') setRankedLikes(activity.liked);
                setSort(next);
            },
            onFilter(next) {
                clearPublished();
                setFilters(next);
            },
            subscribers: comments.some((comment) => comment.subscribers !== undefined),
        },
        threads: sortedThreads(threads, sort, rankedLikes),
        visible,
        published,
        clearPublished,
        clearFilters,
        edit: add,
        publish,
        reply,
        toggleLike,
    };
}
