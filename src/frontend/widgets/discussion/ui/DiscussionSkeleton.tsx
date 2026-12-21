'use client';

import { useTranslations } from 'next-intl';
import { PublishCommentSkeleton } from '@/frontend/features/publish-comment';
import { Skeleton } from '@/frontend/shared/ui';
import * as S from './DiscussionSkeleton.styles';

/** Показывает единый статус загрузки до появления интерактивных элементов. */
export function DiscussionSkeleton() {
    const t = useTranslations();
    return (
        <S.Loading data-placeholder='' role='status' aria-label={t('Comments.loading')}>
            <S.Bar>
                <S.Count>
                    <Skeleton width='142px' height='26px' />
                </S.Count>
                <Skeleton width='106px' height='40px' radius='10px' />
                <Skeleton width='154px' height='40px' radius='10px' />
            </S.Bar>
            <PublishCommentSkeleton />
            {['78%', '56%', '65%'].map((width) => (
                <S.Entry key={width}>
                    <S.Author>
                        <Skeleton width='40px' height='40px' radius='50%' />
                        <S.Identity>
                            <Skeleton width='65%' height='17px' />
                        </S.Identity>
                    </S.Author>
                    <S.Body>
                        <Skeleton />
                        <Skeleton width={width} />
                        <Skeleton width='90px' height='24px' />
                    </S.Body>
                </S.Entry>
            ))}
        </S.Loading>
    );
}
