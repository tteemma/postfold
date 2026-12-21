import { FeedPage } from "@/frontend/pages/feed";

export default async function Home({ searchParams }: PageProps<"/">) {
  return <FeedPage saved={(await searchParams).saved === "1"} />;
}
