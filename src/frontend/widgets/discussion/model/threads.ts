import type { Account, CommentData } from '@/shared/contracts';
import type { Activity, Filters, Sort, Thread } from './types';

/**
 * Объединяет публикации вкладки с серверным снимком. При совпадении локальных ID
 * побеждает снимок, а для собственных комментариев используется текущий профиль.
 * Префикс источника разделяет ключи API и SQLite с одинаковым номером.
 */
export function threadsFor(comments: readonly CommentData[], activity: Activity, viewer?: Account | null): Thread[] {
    const local = new Map<number, CommentData>();
    const remote: CommentData[] = [];
    for (const comment of activity.added) local.set(comment.id, comment);
    for (const comment of comments) {
        if (comment.author) local.set(comment.id, comment);
        else remote.push(comment);
    }
    const replies = new Map<string, CommentData[]>();
    const roots: CommentData[] = [];
    for (const entry of [...local.values()].sort((a, b) => a.id - b.id)) {
        const comment =
            viewer && entry.author?.id === viewer.id && entry.author !== viewer
                ? { ...entry, name: viewer.name, author: viewer }
                : entry;
        if (!comment.parentKey) roots.push(comment);
        else {
            const children = replies.get(comment.parentKey) ?? [];
            children.push(comment);
            replies.set(comment.parentKey, children);
        }
    }
    roots.reverse();
    return [...roots, ...remote].map((comment) => {
        const key = (comment.author ? 'local-' : 'remote-') + comment.id;
        return {
            key,
            comment,
            mine: !!viewer && comment.author?.id === viewer.id,
            liked: !!activity.liked[key],
            replies: replies.get(key) ?? [],
        };
    });
}

const INSULTS = new Set([
    'idiot',
    'idiots',
    'moron',
    'stupid',
    'loser',
    'asshole',
    'dumbass',
    'jerk',
    'идиот',
    'идиотка',
    'идиоты',
    'дурак',
    'дура',
    'тупица',
    'дебил',
    'придурок',
    'мудак',
    'урод',
    'кретин',
]);
const normalize = (text: string) => text.toLowerCase().trim().replace(/\s+/gu, ' ');

/** Проверяет текст корня и свойства ветки. Ответы учитывает только по их наличию. */
export function matches(thread: Thread, filters: Filters) {
    const { comment, replies, mine } = thread;
    if (filters.mine && !mine) return false;
    if (filters.replies === 'with' && !replies.length) return false;
    if (filters.replies === 'without' && replies.length) return false;
    if (filters.subscribers !== undefined && (comment.subscribers ?? -1) < filters.subscribers) return false;
    if (filters.author && !normalize(comment.name + ' ' + comment.email).includes(normalize(filters.author)))
        return false;
    const text = normalize(comment.body);
    if (filters.questions && !/[?？؟]/u.test(text)) return false;
    if (filters.offensive && !text.split(/[^\p{L}]+/u).some((word) => INSULTS.has(word))) return false;
    if (filters.phrase && !text.includes(normalize(filters.phrase))) return false;
    if (
        filters.exclude
            ?.split(',')
            .map(normalize)
            .some((term) => term && text.includes(term))
    )
        return false;
    return true;
}

/**
 * Для открытого обсуждения использует снимок лайков на момент выбора сортировки.
 * При равном рейтинге сохраняет порядок входа. Новизну без дат определяет по ID
 * внутри каждого источника, помещая публикации SQLite перед ответом API.
 */
export function sortedThreads(threads: Thread[], sort: Sort, rankedLikes?: Activity['liked']) {
    const score = (thread: Thread) =>
        Number(rankedLikes ? !!rankedLikes[thread.key] : thread.liked) + thread.replies.length;
    return [...threads].sort((a, b) => {
        if (sort === 'top') return score(b) - score(a);
        if (!!a.comment.author !== !!b.comment.author) return a.comment.author ? -1 : 1;
        return b.comment.id - a.comment.id;
    });
}
