'use client';
import { useTranslations } from 'next-intl';
import { ArrowRight, SunMedium } from 'lucide-react';
import { useRef } from 'react';
import type { PostCardProps, PostCardSkeletonProps } from '../model/types';
import { postUrl } from '@/frontend/shared/lib/routes';
import { ActionLabel, NavigationLink, Skeleton, useDestination } from '@/frontend/shared/ui';
import { Cover, CoverSkeleton } from './Cover';
import { rememberPreview } from '../lib/preview';
import * as S from './PostCard.styles';

/** Сохраняет превью при переходе по ссылке, оставляя действие отдельной кнопкой. */
export function PostCard({ post, view, eager, action, saved }: PostCardProps) {
    const t = useTranslations();
    const image = useRef<HTMLImageElement>(null);
    const href = postUrl(post.id, saved);
    const pending = useDestination() === href;
    const featured = view === 'featured';
    return (
        <S.Card className={'card ' + view}>
            <NavigationLink
                className='card-body'
                href={href}
                prefetch={false}
                onNavigate={() => rememberPreview(post.id, image.current)}
            >
                <Cover ref={image} id={post.id} variant={view} eager={eager} />
                <div className='copy' data-card-copy={featured ? undefined : ''}>
                    {featured ? (
                        <>
                            <span data-intro='' className='feature-label'>
                                <SunMedium size={22} strokeWidth={2.4} />
                                {t('Feed.featured')}
                            </span>
                            <h1 data-intro=''>{post.title}</h1>
                        </>
                    ) : (
                        <h2>{post.title}</h2>
                    )}
                    <p data-intro={featured ? '' : undefined} aria-busy={pending}>
                        {post.body}
                        {pending && (
                            <span role='status' aria-label={t('Post.loading')}>
                                <Skeleton height='100%' />
                            </span>
                        )}
                    </p>
                    {featured && (
                        <ActionLabel className='read'>
                            {t('Feed.read')} <ArrowRight size={18} />
                        </ActionLabel>
                    )}
                </div>
            </NavigationLink>
            {action}
        </S.Card>
    );
}

/** Повторяет геометрию карточки без интерактивных элементов. */
export function PostCardSkeleton({ view }: PostCardSkeletonProps) {
    return (
        <S.Card aria-hidden='true' className={view}>
            <div className='card-body'>
                <CoverSkeleton variant={view} />
                <div className='copy'>
                    <Skeleton width='87%' height={view === 'grid' ? '1.5em' : '1.25em'} />
                    <Skeleton width='60%' height={view === 'grid' ? '1.5em' : '1.25em'} />
                    <Skeleton width='94%' />
                    {view === 'grid' && <Skeleton width='75%' />}
                </div>
            </div>
        </S.Card>
    );
}
