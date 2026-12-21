import "server-only";
import { notFound } from "next/navigation";
import { findComments } from "./repository";

export async function getComments(postId: number) {
  return (await findComments(postId)) ?? notFound();
}

// A missing discussion must not turn an existing post into a 404.
export async function getOptionalComments(postId: number) {
  return findComments(postId).catch(() => null);
}
