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
