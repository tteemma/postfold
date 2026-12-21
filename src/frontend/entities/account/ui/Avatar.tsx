'use client';
import type { AvatarProps } from '../model/types';
import * as S from './Avatar.styles';

/** Декоративное фото без повторного озвучивания имени или первый символ имени. */
export function Avatar({ account, size = 40 }: AvatarProps) {
    return account.avatar ? (
        <S.Photo unoptimized src={account.avatar} width={size} height={size} alt='' />
    ) : (
        <>{Array.from(account.name.trim())[0]?.toUpperCase() || '?'}</>
    );
}
