import { notFound } from 'next/navigation';
import { isSaved, parsePostSlug } from '@/frontend/shared/lib/routes';
import { PostPage } from '@/frontend/pages/post';
import { CommentsPage } from '@/frontend/pages/comments';

/** Разбирает обе формы адреса до загрузки данных и отправки заголовков. */
export default async function Detail({ params, searchParams }: PageProps<'/[slug]'>) {
    const route = parsePostSlug((await params).slug);
    if (!route) notFound();
    const saved = isSaved((await searchParams).saved);
    return route.comments ? <CommentsPage id={route.id} saved={saved} /> : <PostPage id={route.id} saved={saved} />;
}
