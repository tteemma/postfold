import { z } from 'zod';

export const postSchema = z.object({
    id: z.number().int().positive(),
    userId: z.number(),
    title: z.string(),
    body: z.string(),
});
export type Post = z.infer<typeof postSchema>;
export type PostPage = { posts: Post[]; more: boolean };

export const commentSchema = z.object({
    id: z.number(),
    name: z.string(),
    body: z.string(),
    email: z.string(),
    subscribers: z.number().int().nonnegative().optional(),
});
export type CommentData = z.infer<typeof commentSchema> & {
    author?: Account;
    parentKey?: string;
};

export type Account = { id: number; name: string; avatar?: string };
