'use client';
import * as S from './Skeleton.styles';
import type { SkeletonProps } from './Skeleton.types';

/** Резервирует место, оставляя объявление статуса загрузки родителю. */
export function Skeleton({ width = '100%', height = '1em', radius = '8px', className }: SkeletonProps) {
    return <S.Bar aria-hidden='true' className={className} style={{ width, height, borderRadius: radius }} />;
}
