'use client';
import Image from 'next/image';
import { useState } from 'react';
import { Skeleton } from '@/frontend/shared/ui';
import { previewFor } from '../lib/preview';
import { COVER_SIZES } from '../config/sizes';
import type { CoverProps, CoverStatus } from '../model/types';
import * as S from './Cover.styles';

/** Смена поста сбрасывает состояние загрузки вместе с превью предыдущего ID. */
export function Cover(props: CoverProps) {
    return <CoverFrame key={props.id} {...props} />;
}

function Placeholder() {
    return (
        <S.Loading>
            <Skeleton height='100%' radius='0' />
        </S.Loading>
    );
}

/** Резервирует размеры выбранного варианта до получения поста. */
export function CoverSkeleton({ variant }: Pick<CoverProps, 'variant'>) {
    return (
        <S.Frame data-variant={variant} aria-hidden='true'>
            <Placeholder />
        </S.Frame>
    );
}

function CoverFrame({ ref, id, variant, eager }: CoverProps) {
    const [thumbnail] = useState(() => (variant === 'reader' ? previewFor(id) : undefined));
    const [status, setStatus] = useState<CoverStatus>('pending');
    const preload = variant === 'featured' || variant === 'reader';
    return (
        <S.Frame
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
                    sizes={COVER_SIZES[variant]}
                    data-preview={thumbnail ? '' : undefined}
                />
            )}
        </S.Frame>
    );
}
