import type { CommentData } from "@/shared/contracts";

export type Sort = "top" | "newest";
export type Filters = {
  replies?: "with" | "without";
  questions?: boolean;
  offensive?: boolean;
  mine?: boolean;
  author?: string;
  phrase?: string;
  exclude?: string;
  subscribers?: number;
};
export type Activity = {
  added: CommentData[];
  liked: Record<string, boolean>;
  replies: Record<string, CommentData[]>;
};
export type Thread = {
  key: string;
  comment: CommentData;
  mine: boolean;
  liked: boolean;
  replies: CommentData[];
};

export function threadsFor(
  comments: CommentData[],
  activity: Activity,
): Thread[] {
  function thread(comment: CommentData, key: string, mine: boolean) {
    return {
      key,
      comment,
      mine,
      liked: !!activity.liked[key],
      replies: activity.replies[key] ?? [],
    };
  }
  // The mock POST endpoint reuses IDs. Local sequence numbers stay stable
  // across reordering, filtering and subsequent submissions.
  return [
    ...activity.added
      .map((comment, i) => thread(comment, "local-" + i, true))
      .reverse(),
    ...comments.map((comment) =>
      thread(comment, "remote-" + comment.id, false),
    ),
  ];
}

const insults = new Set([
  "idiot",
  "idiots",
  "moron",
  "stupid",
  "loser",
  "asshole",
  "dumbass",
  "jerk",
  "идиот",
  "идиотка",
  "идиоты",
  "дурак",
  "дура",
  "тупица",
  "дебил",
  "придурок",
  "мудак",
  "урод",
  "кретин",
]);
const normalize = (text: string) =>
  text.toLowerCase().trim().replace(/\s+/gu, " ");

export function matches(thread: Thread, filters: Filters) {
  const { comment, replies, mine } = thread;
  if (filters.mine && !mine) return false;
  if (filters.replies === "with" && !replies.length) return false;
  if (filters.replies === "without" && replies.length) return false;
  if (
    filters.subscribers !== undefined &&
    (comment.subscribers ?? -1) < filters.subscribers
  )
    return false;
  if (
    filters.author &&
    !normalize(comment.name + " " + comment.email).includes(
      normalize(filters.author),
    )
  )
    return false;
  const text = normalize(comment.body);
  if (filters.questions && !/[?？؟]/u.test(text)) return false;
  if (
    filters.offensive &&
    !text.split(/[^\p{L}]+/u).some((word) => insults.has(word))
  )
    return false;
  if (filters.phrase && !text.includes(normalize(filters.phrase))) return false;
  if (
    filters.exclude
      ?.split(",")
      .map(normalize)
      .some((term) => term && text.includes(term))
  )
    return false;
  return true;
}

export function sortedThreads(threads: Thread[], sort: Sort) {
  const score = (thread: Thread) =>
    Number(thread.liked) + thread.replies.length;
  // Stable ties retain API order. The API provides sequential IDs but no dates.
  return [...threads].sort((a, b) => {
    if (sort === "top") return score(b) - score(a);
    if (a.mine || b.mine) return Number(b.mine) - Number(a.mine);
    return b.comment.id - a.comment.id;
  });
}
