'use client';
import styled from '@emotion/styled';
import { PostCardSkeleton } from '@/frontend/entities/post';
import { Skeleton } from '@/frontend/shared/ui';
import type { View } from '../model';
export const Toolbar = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 42px 0 24px;
    h1,
    h2 {
        font-size: clamp(26px, 2.8vw, 34px);
        letter-spacing: -0.035em;
        font-weight: 630;
    }
    @media (max-width: 700px) {
        margin: 28px 0 18px;
    }
    .saved-feed & {
        margin-top: 12px;
    }
`;
export const Cards = styled.div`
    overflow-anchor: none;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 40px 26px;
    @media (max-width: 960px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 36px 20px;
    }
    @media (max-width: 640px) {
        grid-template-columns: 100%;
    }
    > [aria-hidden] {
        animation: pf-delayed 120ms step-end;
    }
    &[data-view='list'] {
        grid-template-columns: 100%;
        gap: 22px;
    }
`;
const FeaturedPlaceholder = styled.div`
    min-height: clamp(400px, 35vw, 454px);
    display: grid;
    align-content: center;
    gap: 16px;
    background: var(--wash);
    padding: clamp(30px, 3vw, 42px) clamp(32px, 4.4vw, 64px);
    border-radius: 24px;
    > div {
        width: min(57%, 608px);
        display: grid;
        gap: 14px;
    }
    @media (max-width: 700px) {
        min-height: 460px;
        padding: 164px 24px 24px;
        > div {
            width: 100%;
        }
        border-radius: var(--radius);
    }
`;

export const Pending = styled.span`
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
`;

export function PendingCards({ view }: { view: View }) {
    return Array.from({ length: 6 }, (_, index) => <PostCardSkeleton key={index} view={view} />);
}

export function FeedSkeleton({ saved = false }: { saved?: boolean }) {
    return (
        <div
            className={saved ? 'saved-feed' : 'feed'}
            data-placeholder=''
            role='status'
            aria-label={saved ? 'Loading saved posts' : 'Loading posts'}
        >
            {!saved && (
                <FeaturedPlaceholder>
                    <Skeleton width='126px' height='1.2em' />
                    <div>
                        <Skeleton height='clamp(26px, 3vw, 40px)' />
                        <Skeleton width='80%' height='clamp(26px, 3vw, 40px)' />
                        <Skeleton width='92%' />
                        <Skeleton width='64%' />
                    </div>
                    <Skeleton width='144px' height='46px' radius='32px' />
                </FeaturedPlaceholder>
            )}
            <Toolbar>
                <Skeleton width='min(52%, 180px)' height='1.75em' />
                <Skeleton width='92px' height='44px' radius='13px' />
            </Toolbar>
            <Cards>
                <PendingCards view='grid' />
            </Cards>
        </div>
    );
}
