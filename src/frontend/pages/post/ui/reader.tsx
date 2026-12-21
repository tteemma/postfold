'use client';
import { useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Skeleton, Button, useDestination } from '@/frontend/shared/ui';
import { CoverSkeleton } from '@/frontend/entities/post';
import { DiscussionSkeleton } from '@/frontend/widgets/discussion';
import { parsePostSlug } from '@/frontend/shared/lib/routes';
import styled from '@emotion/styled';
export const Reader = styled.article`
    max-width: 830px;
    margin: auto;
    overflow-wrap: anywhere;
    @media (prefers-reduced-motion: no-preference) {
        h1 {
            animation: pf-enter var(--settle) var(--ease-out);
        }
        h1 + div {
            animation: pf-enter var(--settle) var(--ease-out) 35ms backwards;
        }
    }
    @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
        nav a svg {
            transition: transform var(--fast) var(--ease-out);
        }
        nav a:hover svg {
            transform: translateX(-3px);
        }
        nav a[rel='next']:hover svg {
            transform: translateX(3px);
        }
    }
    h1 {
        font-size: clamp(30px, 3.6vw, 46px);
        letter-spacing: -0.04em;
        line-height: 1.1;
    }
    > div > p {
        font-size: clamp(18px, 1.5vw, 20px);
        line-height: 1.58;
        margin: 22px 0 24px;
        white-space: normal;
    }
    > div > p:first-letter {
        text-transform: uppercase;
    }
    @media (max-width: 700px) {
        > div > p {
            margin: 18px 0 22px;
        }
    }
`;
export const Byline = styled.div`
    display: flex;
    align-items: center;
    gap: 7px;
    margin: 13px 0 18px;
    color: var(--muted);
    font-size: 15px;
    font-weight: 500;
    button {
        margin-left: auto;
    }
    @media (max-width: 360px) {
        gap: 4px;
        font-size: 13px;
        button[data-label] {
            padding: 0 10px;
        }
    }
    span[aria-hidden] {
        margin: 0 3px;
    }
`;

const Thread = styled.div`
    max-width: 830px;
    margin: 32px auto 0;
    border-top: 1px solid var(--line);
    overflow-wrap: anywhere;
    &:empty {
        display: none;
    }
`;
const Placeholder = styled.div`
    display: grid;
    gap: 14px;
    > div {
        align-items: center;
        justify-content: space-between;
        display: flex;
        gap: 12px;
    }
`;

function ArticleSkeleton() {
    return (
        <Placeholder role='status' aria-label='Loading post'>
            <Skeleton width='88%' height='clamp(30px,3.6vw,46px)' />
            <div>
                <Skeleton width='165px' height='20px' />
                <Skeleton width='100px' height='42px' radius='30px' />
            </div>
            <CoverSkeleton variant='reader' />
            <Skeleton height='20px' />
            <Skeleton width='78%' height='20px' />
        </Placeholder>
    );
}

export function ArticleBody({ children }: { children: ReactNode }) {
    const href = useDestination();
    const route = href ? parsePostSlug(href.slice(1)) : null;
    return (
        <>
            {route && !route.comments && <ArticleSkeleton />}
            <div hidden={!!route && !route.comments}>{children}</div>
        </>
    );
}

export function ArticleRetry() {
    const router = useRouter();
    const [pending, start] = useTransition();
    return pending ? (
        <ArticleSkeleton />
    ) : (
        <div role='alert'>
            Couldn’t load this post. <Button onClick={() => start(() => router.refresh())}>Try again</Button>
        </div>
    );
}
export function BelowPost({ children }: { children: ReactNode }) {
    const href = useDestination();
    const route = href ? parsePostSlug(href.slice(1)) : null;
    return (
        <Thread>
            {route && <DiscussionSkeleton />}
            <div hidden={!!route}>{children}</div>
        </Thread>
    );
}
