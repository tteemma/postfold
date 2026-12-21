'use client';
import { useState, type Ref } from 'react';
import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import Image from 'next/image';
import { Skeleton } from '@/frontend/shared/ui';
import { previewFor } from '../lib/preview';

const sizes = {
    reader: '(min-width: 904px) 830px, 94vw',
    featured: '(min-width: 1300px) 1200px, 94vw',
    list: '(max-width: 960px) 25vw, (min-width: 1300px) 250px, 20vw',
    grid: '(max-width: 640px) 94vw, (max-width: 960px) 45vw, (min-width: 1300px) 384px, 31vw',
    discussion: '(max-width: 700px) 23vw, 132px',
};

type Props = {
    ref?: Ref<HTMLImageElement>;
    id: number;
    variant: keyof typeof sizes;
    eager?: boolean;
};

export function Cover(props: Props) {
    return <CoverFrame key={props.id} {...props} />;
}

function Placeholder() {
    return (
        <Loading>
            <Skeleton height='100%' radius='0' />
        </Loading>
    );
}

export function CoverSkeleton({ variant }: Pick<Props, 'variant'>) {
    return (
        <Frame data-variant={variant} aria-hidden='true'>
            <Placeholder />
        </Frame>
    );
}

function CoverFrame({ ref, id, variant, eager }: Props) {
    const [thumbnail] = useState(() => (variant === 'reader' ? previewFor(id) : undefined));
    const [status, setStatus] = useState<'pending' | 'ready' | 'failed'>('pending');
    const preload = variant === 'featured' || variant === 'reader';
    return (
        <Frame
            className='cover'
            data-variant={variant}
            data-failed={status === 'failed' || undefined}
            style={thumbnail ? { backgroundImage: `url(${thumbnail})` } : undefined}
        >
            {status === 'pending' && !thumbnail && <Placeholder />}
            {status !== 'failed' && (
                <Image
                    ref={ref}
                    onError={() => setStatus('failed')}
                    onLoad={() => setStatus('ready')}
                    data-ready={status === 'ready' ? '' : undefined}
                    alt=''
                    src={`/api/covers/${id}`}
                    fill
                    preload={preload}
                    loading={!preload && (eager || variant === 'discussion') ? 'eager' : undefined}
                    sizes={sizes[variant]}
                    data-preview={thumbnail ? '' : undefined}
                />
            )}
        </Frame>
    );
}

const develop = keyframes`
  from {opacity:.82;}
`;

const drift = keyframes`
  to { scale: 1.045; }
`;

const Loading = styled.div`
    position: absolute;
    inset: 0;
    animation: pf-delayed 120ms step-end;
`;

const Frame = styled.div`
    position: relative;
    overflow: hidden;
    background: var(--wash);
    &[data-failed] {
        background-image: linear-gradient(135deg, #537c82, #a8bdb3 58%, #efb582);
    }
    background-position: center;
    background-size: cover;
    border-radius: var(--radius);
    aspect-ratio: 1.65;
    img {
        object-fit: cover;
    }
    img[data-preview]:not([data-ready]) {
        opacity: 0;
    }
    @media (prefers-reduced-motion: no-preference) {
        img {
            transform: scale(var(--photo-scale, 1));
            transition:
                transform var(--reveal) var(--ease-photo),
                opacity var(--settle) var(--ease-photo);
        }
    }
    &[data-variant='featured'] {
        position: absolute;
        inset: 0;
        aspect-ratio: auto;
        z-index: -1;
        background: #262d2a;
        > div {
            opacity: 0.15;
        }
        @media (prefers-reduced-motion: no-preference) {
            animation: ${develop} var(--reveal) var(--ease-photo);
        }
        img {
            object-position: center 67%;
        }
        @supports (animation-timeline: view()) {
            @media (min-width: 961px) and (prefers-reduced-motion: no-preference) {
                animation:
                    ${develop} var(--reveal) var(--ease-photo),
                    ${drift} linear both;
                animation-timeline: auto, view();
                animation-range:
                    normal,
                    exit 0% exit 100%;
            }
        }
        @media (max-width: 700px) {
            height: 230px;
            mask-image: linear-gradient(black 55%, transparent);
            img {
                object-position: 68% 90%;
            }
        }
    }
    &[data-variant='list'] {
        @media (max-width: 960px) {
            aspect-ratio: 1.3;
        }
        @media (max-width: 700px) {
            aspect-ratio: 1;
            border-radius: var(--radius-small);
        }
    }
    &[data-variant='reader'] {
        aspect-ratio: auto;
        height: clamp(164px, 28vh, 236px);
        @media (max-width: 700px) {
            height: clamp(136px, 40vw, 190px);
            border-radius: 14px;
        }
    }
    &[data-variant='discussion'] {
        flex: none;
        width: 132px;
        aspect-ratio: 1.4;
        border-radius: var(--radius-small);
        @media (max-width: 700px) {
            width: 24%;
            aspect-ratio: 0.85;
        }
    }
`;
