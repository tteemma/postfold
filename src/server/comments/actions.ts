"use server";

import { z } from "zod";
import { createComment } from "./repository";

const fields = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().max(254),
  body: z.string().trim().min(1).max(2000),
});

export async function publish(postId: number, form: FormData) {
  if (
    !Number.isSafeInteger(postId) ||
    postId < 1 ||
    !(form instanceof FormData)
  )
    return null;
  const result = fields.safeParse(Object.fromEntries(form));
  if (!result.success) return null;
  try {
    return await createComment(postId, result.data);
  } catch {
    return null;
  }
}
