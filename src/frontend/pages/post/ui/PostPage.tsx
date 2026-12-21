import { Suspense } from "react";
import type { Post } from "@/shared/contracts";
import { UserRound } from "lucide-react";
import { getPost, getPostNeighbors } from "@/server/posts";
import { Cover } from "@/frontend/entities/post";
import {
  PostNavigation,
  PostActions,
} from "@/frontend/widgets/post-navigation";
import { Reader, Byline } from "./reader";

async function Navigation({
  post,
  links,
}: {
  post: Post;
  links: ReturnType<typeof getPostNeighbors>;
}) {
  return <PostNavigation post={post} neighbors={await links} />;
}

export async function PostPage({ id }: { id: number }) {
  const links = getPostNeighbors(id);
  const post = await getPost(id);
  return (
    <Reader>
      <Suspense
        fallback={
          <PostNavigation
            post={post}
            neighbors={{ previous: null, next: null }}
          />
        }
      >
        <Navigation post={post} links={links} />
      </Suspense>
      <h1>{post.title}</h1>
      <Byline>
        <UserRound size={17} />
        Author {post.userId}
        <span aria-hidden="true">·</span>Post {post.id}
      </Byline>
      <Cover key={id} id={id} reader />
      <p>{post.body}</p>
      <PostActions post={post} />
    </Reader>
  );
}
