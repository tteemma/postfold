"use client";

import styled from "@emotion/styled";
import { useState } from "react";
import { ChevronDown, ThumbsUp, UserRound } from "lucide-react";
import { Comment } from "@/frontend/entities/comment";
import { PublishCommentForm } from "@/frontend/features/publish-comment";
import { Button } from "@/frontend/shared/ui";
import type { CommentData } from "@/shared/contracts";
import { useActivity } from "../model/activity";
import {
  threadsFor,
  sortedThreads,
  matches,
  type Sort,
  type Filters,
  type Thread,
} from "../model/threads";
import { CommentControls } from "./CommentControls";

type Props = { id: number; comments: CommentData[]; compact?: boolean };

export function Discussion({ id, comments, compact }: Props) {
  const { activity, update } = useActivity(id);
  const [sort, setSort] = useState<Sort>("top");
  const [filters, setFilters] = useState<Filters>({});
  const [composing, setComposing] = useState(!compact);
  const threads = threadsFor(comments, activity);
  const visible = new Set(threads.filter((thread) => matches(thread, filters)));
  const count = threads.reduce(
    (sum, thread) => sum + 1 + thread.replies.length,
    0,
  );

  function publish(comment: CommentData) {
    update((prev) => ({ ...prev, added: [...prev.added, comment] }));
    setFilters({});
    setSort("newest");
  }

  return (
    <>
      <CommentControls
        count={count}
        sort={sort}
        filters={filters}
        onSort={setSort}
        onFilter={setFilters}
        subscribers={comments.some(
          (comment) => comment.subscribers !== undefined,
        )}
      />
      {Object.keys(filters).length > 0 && (
        <Summary>
          <span aria-live="polite">
            {visible.size
              ? `Showing ${visible.size} of ${threads.length} threads`
              : "No matching comments"}
          </span>
          <Button variant="plain" onClick={() => setFilters({})}>
            Clear filters
          </Button>
        </Summary>
      )}
      {composing ? (
        <PublishCommentForm
          postId={id}
          onPublished={publish}
          onCancel={compact ? () => setComposing(false) : undefined}
        />
      ) : (
        <Start variant="plain" onClick={() => setComposing(true)}>
          <UserRound size={21} />
          <span>Add a comment…</span>
        </Start>
      )}
      {sortedThreads(threads, sort).map((thread) => (
        <CommentThread
          key={thread.key}
          id={id}
          thread={thread}
          hidden={!visible.has(thread)}
          onReply={(comment) => {
            update((prev) => ({
              ...prev,
              replies: {
                ...prev.replies,
                [thread.key]: [...(prev.replies[thread.key] ?? []), comment],
              },
            }));
            if (filters.replies === "without") setFilters({});
          }}
          onLike={() =>
            update((prev) => ({
              ...prev,
              liked: { ...prev.liked, [thread.key]: !prev.liked[thread.key] },
            }))
          }
        />
      ))}
    </>
  );
}

function CommentThread({
  id,
  thread,
  hidden,
  onLike,
  onReply,
}: {
  id: number;
  thread: Thread;
  hidden: boolean;
  onLike: () => void;
  onReply: (comment: CommentData) => void;
}) {
  const [replying, setReplying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  // Keep the uncontrolled reply form mounted if a filter temporarily hides it.
  if (hidden && !replying) return null;
  const { comment, liked, replies } = thread;
  return (
    <Comment comment={comment} hidden={hidden}>
      <Responses>
        <div>
          <Button
            variant="plain"
            aria-label={`Like comment by ${comment.name}`}
            aria-pressed={liked}
            onClick={onLike}
          >
            <ThumbsUp size={17} fill={liked ? "currentColor" : "none"} />
            {liked && 1}
          </Button>
          {!replying && (
            <Button variant="plain" onClick={() => setReplying(true)}>
              Reply
            </Button>
          )}
          {replies.length > 0 && (
            <Button
              variant="plain"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              <ChevronDown size={16} />
              {replies.length} {replies.length === 1 ? "reply" : "replies"}
            </Button>
          )}
        </div>
        {replying && (
          <PublishCommentForm
            postId={id}
            reply
            onCancel={() => setReplying(false)}
            onPublished={(value) => {
              onReply(value);
              setReplying(false);
              setExpanded(true);
            }}
          />
        )}
        {expanded &&
          replies.map((reply, i) => <Comment key={i} comment={reply} />)}
      </Responses>
    </Comment>
  );
}

const Responses = styled.div`
  margin: 8px 0 0 60px;
  > div:first-child {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  > div:first-child button {
    font-weight: 600;
    gap: 6px;
    font-size: 14px;
    padding: 0 6px;
    min-height: 36px;
    border-radius: 10px;
  }
  > div:first-child button:hover {
    background: var(--wash);
  }
  button[aria-pressed="true"] svg {
    color: var(--accent);
  }
  button[aria-expanded="true"] svg {
    transform: rotate(180deg);
  }
  section {
    padding: 18px 0 0;
  }
  form {
    margin-top: 10px;
  }
  @media (max-width: 700px) {
    margin-left: 0;
    section {
      margin-left: 20px;
    }
  }
`;
const Start = styled(Button)`
  width: 100%;
  gap: 16px;
  font-size: 15px;
  text-align: left;
  color: var(--muted);
  svg {
    box-sizing: content-box;
    padding: 10px;
    background: var(--wash);
    border-radius: 50%;
  }
  span {
    flex: 1;
    border-bottom: 1px solid var(--field-border);
    padding: 8px 0;
  }
  &:hover {
    color: var(--ink);
  }
`;
const Summary = styled.div`
  margin-bottom: 16px;
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
  font-size: 14px;
  color: var(--muted);
  button {
    color: var(--ink);
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;
