import "server-only";
import { notFound } from "next/navigation";
import type { PostPage } from "@/shared/contracts";
import { findPost, findPosts } from "./repository";

const pageSize = 12;

export async function pageOfPosts(offset: number): Promise<PostPage> {
  // The extra row tells us whether another page exists without a count request.
  const rows = (await findPosts(offset, pageSize + 1)) ?? notFound();
  return { posts: rows.slice(0, pageSize), more: rows.length > pageSize };
}

export async function getPost(id: number) {
  return (await findPost(id)) ?? notFound();
}

// JSONPlaceholder numbers posts consecutively, starting at 1. Only link
// to neighbours present in the returned window, including at either edge.
export async function getPostNeighbors(id: number) {
  const rows = await findPosts(Math.max(0, id - 2), 3).catch(() => null);
  const index = rows?.findIndex((post) => post.id === id) ?? -1;
  if (!rows || index < 0) return { previous: null, next: null };
  return {
    previous: rows[index - 1]?.id ?? null,
    next: rows[index + 1]?.id ?? null,
  };
}
