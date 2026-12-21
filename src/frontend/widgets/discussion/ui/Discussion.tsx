"use client";

import styled from "@emotion/styled";
import { useState } from "react";
import { Comment } from "@/frontend/entities/comment";
import { PublishCommentForm } from "@/frontend/features/publish-comment";
import type { CommentData } from "@/shared/contracts";

type Props = {
  id: number;
  comments: CommentData[];
};

export function Discussion({ id, comments }: Props) {
  const [added, setAdded] = useState<CommentData[]>([]);

  return (
    <>
      <Heading>
        Comments <span>{comments.length + added.length}</span>
      </Heading>
      <PublishCommentForm
        postId={id}
        onPublished={(comment) => setAdded((prev) => [comment, ...prev])}
      />
      {/* JSONPlaceholder reuses the same id. New items only prepend, so the
          position from the end stays stable for this discussion. */}
      {added.map((item, index) => (
        <Comment key={added.length - index} comment={item} />
      ))}
      {comments.map((item) => (
        <Comment key={item.id} comment={item} />
      ))}
    </>
  );
}

const Heading = styled.h2`
  margin: 32px 0 22px;
  font-size: 32px;
  letter-spacing: -0.035em;
  span {
    color: var(--muted);
    font-weight: 450;
  }
  @media (max-width: 700px) {
    font-size: 26px;
    margin: 24px 0 18px;
  }
`;
