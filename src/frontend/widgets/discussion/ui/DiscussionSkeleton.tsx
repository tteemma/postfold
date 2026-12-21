'use client';

import styled from '@emotion/styled';
import { PublishCommentSkeleton } from '@/frontend/features/publish-comment';
import { Skeleton } from '@/frontend/shared/ui';
import { Bar } from './controls.styles';

export function DiscussionSkeleton() {
    return (
        <Loading data-placeholder='' role='status' aria-label='Loading comments'>
            <Bar>
                <Count>
                    <Skeleton width='142px' height='26px' />
                </Count>
                <Skeleton width='106px' height='40px' radius='10px' />
                <Skeleton width='154px' height='40px' radius='10px' />
            </Bar>
            <PublishCommentSkeleton />
            {['78%', '56%', '65%'].map((width) => (
                <Entry key={width}>
                    <Author>
                        <Skeleton width='40px' height='40px' radius='50%' />
                        <Identity>
                            <Skeleton width='65%' height='17px' />
                        </Identity>
                    </Author>
                    <Body>
                        <Skeleton />
                        <Skeleton width={width} />
                        <Skeleton width='90px' height='24px' />
                    </Body>
                </Entry>
            ))}
        </Loading>
    );
}

const Loading = styled.div`
    animation: pf-delayed 120ms step-end;
    display: flow-root;
`;
const Count = styled.div`
    margin-right: 12px;
    @media (max-width: 660px) {
        width: 100%;
        margin: 0 0 6px;
    }
`;
const Author = styled.div`
    display: flex;
    align-items: center;
    gap: 14px;
`;
const Identity = styled.div`
    display: grid;
    gap: 8px;
    width: min(54%, 230px);
`;
const Entry = styled.div`
    padding: 10px 0 16px;
`;
const Body = styled.div`
    margin: -10px 0 0 54px;
    display: grid;
    gap: 12px;
`;
