import { z } from "zod";
import { notFound } from "next/navigation";

const post = z.object({
  id: z.number().int().positive(),
  userId: z.number(),
  title: z.string(),
  body: z.string(),
});
export type Post = z.infer<typeof post>;
export const fields = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().max(254),
  body: z.string().trim().min(1).max(2000),
});
const comment = z.object({
  id: z.number(),
  name: z.string(),
  body: z.string(),
  email: z.string(),
});
export type CommentData = z.infer<typeof comment>;

export async function request(path: string, data?: z.infer<typeof fields>) {
  const url =
    (process.env.POSTS_ORIGIN || "https://jsonplaceholder.typicode.com") +
    "/posts" +
    path;
  const signal = AbortSignal.timeout(10000);
  const read = () => fetch(url, { signal, next: { revalidate: 300 } });
  const response = data
    ? await fetch(url, {
        signal,
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
    : await read().catch((error) => {
        // Retry a dropped connection once, within the original timeout.
        if (signal.aborted || !(error instanceof TypeError)) throw error;
        return read();
      });
  if (response.status === 404 && !data) notFound();
  if (!response.ok) throw Error("Posts API: " + response.status);
  return response.json();
}
export async function pageOfPosts(offset: number) {
  const rows = post
    .array()
    .parse(await request("?_start=" + offset + "&_limit=13"));
  return { posts: rows.slice(0, 12), more: rows.length > 12 };
}
export async function getPost(id: number) {
  return post.parse(await request("/" + id));
}
export async function getComments(id: number) {
  return comment.array().parse(await request("/" + id + "/comments"));
}
