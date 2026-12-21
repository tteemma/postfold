import { pageOfPosts } from "./api";
import Feed from "./feed";
export const dynamic = "force-dynamic";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const saved = (await searchParams).saved === "1";
  return (
    <Feed
      key={String(saved)}
      saved={saved}
      initial={saved ? { posts: [], more: false } : await pageOfPosts(0)}
    />
  );
}
