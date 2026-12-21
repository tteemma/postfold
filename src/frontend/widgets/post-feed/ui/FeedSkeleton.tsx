'use client';

import { useTranslations } from 'next-intl';
import { PostCardSkeleton } from '@/frontend/entities/post';
import { Skeleton } from '@/frontend/shared/ui';
import type { FeedSkeletonProps, PendingCardsProps } from '../model/types';
import * as S from './FeedSkeleton.styles';

/** Заполняет место для новых карточек, оставляя старые на месте. */
export function PendingCards({ view }: PendingCardsProps) {
    return Array.from({ length: 6 }, (_, index) => <PostCardSkeleton key={index} view={view} />);
}

/** Резервирует место под ленту и панель при ожидании страницы. */
export function FeedSkeleton({ saved = false }: FeedSkeletonProps) {
    const t = useTranslations();
    return (
        <div
            className={saved ? 'saved-feed' : 'feed'}
            data-placeholder=''
            role='status'
            aria-label={saved ? t('Feed.loadingSaved') : t('Feed.loading')}
        >
            {!saved && (
                <S.FeaturedPlaceholder>
                    <Skeleton width='126px' height='1.2em' />
                    <div>
                        <Skeleton height='clamp(26px, 3vw, 40px)' />
                        <Skeleton width='80%' height='clamp(26px, 3vw, 40px)' />
                        <Skeleton width='92%' />
                        <Skeleton width='64%' />
                    </div>
                    <Skeleton width='144px' height='46px' radius='32px' />
                </S.FeaturedPlaceholder>
            )}
            <S.Toolbar>
                <Skeleton width='min(52%, 180px)' height='1.75em' />
                <Skeleton width='92px' height='44px' radius='13px' />
            </S.Toolbar>
            <S.Cards>
                <PendingCards view='grid' />
            </S.Cards>
        </div>
    );
}
