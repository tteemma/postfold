'use client';
import { ArrowRight, SunMedium } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import type { Post } from '@/shared/contracts';
import { postUrl } from '@/frontend/shared/lib/routes';
import { ActionLabel, NavigationLink, Skeleton, useDestination } from '@/frontend/shared/ui';
import { Cover, CoverSkeleton } from './cover';
import { rememberPreview } from '../lib/preview';
import { Card } from './card-styles';

type Props = {
    post: Post;
    view: 'featured' | 'grid' | 'list';
    eager?: boolean;
    action: ReactNode;
};
export function PostCard({ post, view, eager, action }: Props) {
    const image = useRef<HTMLImageElement>(null);
    const pending = useDestination() === postUrl(post.id);
    const featured = view === 'featured';
    return (
        <Card className={'card ' + view}>
            <NavigationLink
                className='card-body'
                href={postUrl(post.id)}
                prefetch={false}
                onNavigate={() => rememberPreview(post.id, image.current)}
            >
                <Cover ref={image} id={post.id} variant={view} eager={eager} />
                <div className='copy' data-card-copy={featured ? undefined : ''}>
                    {featured ? (
                        <>
                            <span data-intro='' className='feature-label'>
                                <SunMedium size={22} strokeWidth={2.4} />
                                Featured post
                            </span>
                            <h1 data-intro=''>{post.title}</h1>
                        </>
                    ) : (
                        <h2>{post.title}</h2>
                    )}
                    <p data-intro={featured ? '' : undefined} aria-busy={pending}>
                        {post.body}
                        {pending && (
                            <span role='status' aria-label='Loading post'>
                                <Skeleton height='100%' />
                            </span>
                        )}
                    </p>
                    {featured && (
                        <ActionLabel className='read'>
                            Read post <ArrowRight size={18} />
                        </ActionLabel>
                    )}
                </div>
            </NavigationLink>
            {action}
        </Card>
    );
}

export function PostCardSkeleton({ view }: { view: 'grid' | 'list' }) {
    return (
        <Card aria-hidden='true' className={view}>
            <div className='card-body'>
                <CoverSkeleton variant={view} />
                <div className='copy'>
                    <Skeleton width='87%' height={view === 'grid' ? '1.5em' : '1.25em'} />
                    <Skeleton width='60%' height={view === 'grid' ? '1.5em' : '1.25em'} />
                    <Skeleton width='94%' />
                    {view === 'grid' && <Skeleton width='75%' />}
                </div>
            </div>
        </Card>
    );
}
