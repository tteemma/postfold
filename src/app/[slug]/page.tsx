import { notFound } from "next/navigation";
import { parsePostSlug } from "@/frontend/shared/lib/routes";
import { PostPage } from "@/frontend/pages/post";
import { CommentsPage } from "@/frontend/pages/comments";

export default async function Detail({ params }: PageProps<"/[slug]">) {
  const route = parsePostSlug((await params).slug);
  if (!route) notFound();
  return route.comments ? (
    <CommentsPage id={route.id} />
  ) : (
    <PostPage id={route.id} />
  );
}
