"use server";
import { fields, pageOfPosts, request } from "./api";
import { z } from "zod";

export async function loadMore(offset: number) {
  if (!Number.isSafeInteger(offset) || offset < 0) return null;
  try {
    return await pageOfPosts(offset);
  } catch {
    return null;
  }
}
export async function publish(id: number, form: FormData) {
  if (!Number.isSafeInteger(id) || id < 1) return null;
  const result = fields.safeParse(Object.fromEntries(form));
  if (!result.success) return null;
  try {
    const response = await request("/" + id + "/comments", result.data);
    // JSONPlaceholder reuses the same id for every simulated write.
    return { ...result.data, id: z.number().parse(response.id) };
  } catch {
    return null;
  }
}
