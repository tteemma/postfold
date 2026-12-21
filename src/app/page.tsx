import { isSaved } from '@/frontend/shared/lib/routes';
import { FeedPage } from '@/frontend/pages/feed';

/** Выбирает режим ленты по параметру saved. */
export default async function Home({ searchParams }: PageProps<'/'>) {
    return <FeedPage saved={isSaved((await searchParams).saved)} />;
}
