import "server-only";
import { postSchema } from "@/shared/contracts";
import { readJson } from "../shared/json-placeholder";

export function findPosts(offset: number, limit: number) {
  return readJson(
    `/posts?_start=${offset}&_limit=${limit}`,
    postSchema.array(),
  );
}

export function findPost(id: number) {
  return readJson(`/posts/${id}`, postSchema);
}
