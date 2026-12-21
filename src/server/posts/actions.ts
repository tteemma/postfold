"use server";

import { pageOfPosts } from "./index";

export async function loadMore(offset: number) {
  if (!Number.isSafeInteger(offset) || offset < 0) return null;
  try {
    return await pageOfPosts(offset);
  } catch {
    return null;
  }
}
