import { MessagesSquare } from "lucide-react";
import { getPost } from "@/server/posts";
import { Cover } from "@/frontend/entities/post";
import { PostNavigation } from "@/frontend/widgets/post-navigation";
import { ButtonLink } from "@/frontend/shared/ui";
import { commentsUrl } from "@/frontend/shared/lib/routes";
import { Reader } from "./reader";

export async function PostPage({ id }: { id: number }) {
  const post = await getPost(id);
  return (
    <Reader>
      <PostNavigation post={post} />
      <h1>{post.title}</h1>
      <Cover id={id} large />
      <p>{post.body}</p>
      <ButtonLink href={commentsUrl(id)}>
        <MessagesSquare size={20} />
        View comments
      </ButtonLink>
    </Reader>
  );
}
