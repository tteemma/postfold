import "server-only";
import { commentSchema, type CommentData } from "@/shared/contracts";
import { postJson, readJson } from "../shared/json-placeholder";

export function findComments(postId: number) {
  return readJson(`/posts/${postId}/comments`, commentSchema.array());
}

export async function createComment(
  postId: number,
  data: Omit<CommentData, "id">,
): Promise<CommentData> {
  // JSONPlaceholder simulates insertion and reuses an ID across submissions.
  const { id } = await postJson(
    `/posts/${postId}/comments`,
    data,
    commentSchema.pick({ id: true }),
  );
  return { ...data, id };
}
