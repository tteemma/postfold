'use client';

import { useTranslations } from 'next-intl';
import { useAccount } from '@/frontend/entities/account';
import { PublishCommentForm } from '@/frontend/features/publish-comment';
import { Button } from '@/frontend/shared/ui';
import { useDiscussion } from '../model/useDiscussion';
import type { DiscussionProps } from '../model/types';
import { CommentControls } from './CommentControls';
import { CommentThread } from './CommentThread';
import * as S from './Discussion.styles';

/** При смене зрителя сбрасывает черновики и фильтры, оставляя публикации в провайдере. */
export function Discussion(props: DiscussionProps) {
    const viewer = useAccount((state) => state.account?.id);
    return <DiscussionContent key={viewer ?? 'guest'} {...props} />;
}

function DiscussionContent(props: DiscussionProps) {
    const t = useTranslations();
    const {
        controls,
        threads,
        visible,
        published,
        clearPublished,
        clearFilters,
        publish,
        reply,
        toggleLike,
        likedReplies,
        replyCounts,
    } = useDiscussion(props);

    return (
        <>
            <CommentControls {...controls} />
            {Object.keys(controls.filters).length > 0 && (
                <S.Summary>
                    <span aria-live='polite'>
                        {visible.size
                            ? t('Comments.showing', { visible: visible.size, total: threads.length })
                            : t('Comments.noMatches')}
                    </span>
                    <Button variant='plain' onClick={clearFilters}>
                        {t('Comments.clear')}
                    </Button>
                </S.Summary>
            )}
            <PublishCommentForm postId={props.id} onPublished={publish} />
            {threads.map((thread) => (
                <CommentThread
                    key={thread.key}
                    id={props.id}
                    thread={thread}
                    published={published}
                    onToggleReplies={clearPublished}
                    hidden={!visible.has(thread)}
                    onReply={reply}
                    onLike={toggleLike}
                    likedReplies={likedReplies}
                    replyCounts={replyCounts}
                />
            ))}
        </>
    );
}
