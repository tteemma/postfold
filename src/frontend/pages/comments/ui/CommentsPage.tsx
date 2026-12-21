import { getPost } from "@/server/posts";
import { getComments } from "@/server/comments";
import { Discussion } from "@/frontend/widgets/discussion";
import { PostNavigation } from "@/frontend/widgets/post-navigation";
import { Cover } from "@/frontend/entities/post";
import { Thread, Subject } from "./thread";

export async function CommentsPage({ id }: { id: number }) {
  const [post, comments] = await Promise.all([getPost(id), getComments(id)]);
  return (
    <Thread>
      <PostNavigation post={post} />
      <Subject>
        <Cover id={id} variant="discussion" />
        <h1>{post.title}</h1>
      </Subject>
      <Discussion key={id} id={id} comments={comments} />
    </Thread>
  );
}
