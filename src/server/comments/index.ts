import "server-only";
import { notFound } from "next/navigation";
import { findComments } from "./repository";

export async function getComments(postId: number) {
  return (await findComments(postId)) ?? notFound();
}
