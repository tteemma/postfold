import { Suspense } from "react";
import type { Post } from "@/shared/contracts";
import { UserRound } from "lucide-react";
import { getPost, getPostNeighbors } from "@/server/posts";
import { Cover } from "@/frontend/entities/post";
import {
  PostNavigation,
  PostActions,
} from "@/frontend/widgets/post-navigation";
import { getOptionalComments } from "@/server/comments";
import { Discussion } from "@/frontend/widgets/discussion";
import { Reader, Byline, BelowPost } from "./reader";

async function Navigation({
  post,
  links,
}: {
  post: Post;
  links: ReturnType<typeof getPostNeighbors>;
}) {
  return <PostNavigation post={post} neighbors={await links} />;
}

async function InlineDiscussion({ id }: { id: number }) {
  const comments = await getOptionalComments(id);
  return comments ? (
    <Discussion key={id} id={id} comments={comments} compact />
  ) : null;
}

export async function PostPage({ id }: { id: number }) {
  const links = getPostNeighbors(id);
  const post = await getPost(id);
  return (
    <>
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
        <Cover id={id} variant="reader" />
        <p>{post.body}</p>
        <PostActions post={post} />
      </Reader>
      <BelowPost>
        <Suspense
          key={id}
          fallback={<div role="status">Loading comments…</div>}
        >
          <InlineDiscussion id={id} />
        </Suspense>
      </BelowPost>
    </>
  );
}
