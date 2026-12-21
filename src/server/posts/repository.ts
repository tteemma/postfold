import "server-only";
import { postSchema } from "@/shared/contracts";
import { readJson } from "../shared/json-placeholder";

// Share cold reads of public posts until the Next.js Data Cache is populated.
// Never retain an error, a missing post or a second copy of the cached result.
function sharePending<T>(read: (path: string) => Promise<T>) {
  const pending = new Map<string, Promise<T>>();
  return (path: string) => {
    const existing = pending.get(path);
    if (existing) return existing;
    const request = read(path).finally(() => pending.delete(path));
    pending.set(path, request);
    return request;
  };
}

const readPost = sharePending((path) => readJson(path, postSchema));
const readPosts = sharePending((path) => readJson(path, postSchema.array()));

export function findPosts(offset: number, limit: number) {
  return readPosts(`/posts?_start=${offset}&_limit=${limit}`);
}

export function findPost(id: number) {
  return readPost(`/posts/${id}`);
}
