import { pageOfPosts } from "@/server/posts";
import { PostFeed } from "@/frontend/widgets/post-feed";

export async function FeedPage({ saved }: { saved: boolean }) {
  const initial = saved ? { posts: [], more: false } : await pageOfPosts(0);
  return <PostFeed key={String(saved)} saved={saved} initial={initial} />;
}
