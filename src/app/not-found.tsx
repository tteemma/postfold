import { ButtonLink, EmptyState } from '@/frontend/shared/ui';
import { FileQuestion } from 'lucide-react';

/** Единое представление для неверного адреса и отсутствующего поста. */
export default function NotFound() {
    return (
        <EmptyState>
            <FileQuestion size={36} />
            <h1>Post not found</h1>
            <p>Check the address or pick another post from the feed.</p>
            <ButtonLink href='/'>Browse posts</ButtonLink>
        </EmptyState>
    );
}
