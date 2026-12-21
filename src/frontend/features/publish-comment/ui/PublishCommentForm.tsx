import styled from "@emotion/styled";
import { useEffect, useState, type FormEvent } from "react";
import { Button, TextArea, TextField } from "@/frontend/shared/ui";
import { publish } from "@/server/comments/actions";
import type { CommentData } from "@/shared/contracts";

type Submission = "initializing" | "ready" | "pending" | "failed" | "posted";

type Props = {
  postId: number;
  reply?: boolean;
  onCancel?: () => void;
  onPublished: (comment: CommentData) => void;
};

export function PublishCommentForm({
  postId,
  onPublished,
  reply,
  onCancel,
}: Props) {
  const [status, setStatus] = useState<Submission>("initializing");
  useEffect(() => setStatus("ready"), []);
  const disabled = status === "initializing" || status === "pending";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus("pending");
    const comment = await publish(postId, data).catch(() => null);
    if (!comment) {
      setStatus("failed");
      return;
    }
    onPublished(comment);
    form.reset();
    setStatus("posted");
  }

  return (
    <Form method="post" onSubmit={submit}>
      <TextField
        label="Name"
        name="name"
        required
        maxLength={100}
        pattern=".*\S.*"
        disabled={disabled}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        required
        maxLength={254}
        disabled={disabled}
      />
      <TextArea
        label={reply ? "Reply" : "Comment"}
        name="body"
        placeholder={reply ? "Write a reply…" : "Join the discussion…"}
        required
        maxLength={2000}
        disabled={disabled}
      />
      <Actions>
        <Button type="submit" disabled={disabled}>
          {status === "pending"
            ? "Posting…"
            : reply
              ? "Post reply"
              : "Post comment"}
        </Button>
        {onCancel && (
          <Button variant="plain" disabled={disabled} onClick={onCancel}>
            Cancel
          </Button>
        )}
        <span role="status">
          {status === "failed" &&
            "Could not post. Check your details and try again."}
          {status === "posted" && "Comment posted."}
        </span>
      </Actions>
    </Form>
  );
}

const Form = styled.form`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  padding: 24px;
  gap: 18px;
  background: var(--wash);
  border-radius: var(--radius);
  > label:last-of-type {
    grid-column: 1/-1;
  }
  @media (max-width: 700px) {
    grid-template-columns: 1fr;
    padding: 16px;
    gap: 14px;
  }
`;

const Actions = styled.div`
  grid-column: 1/-1;
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  font-size: 14px;
`;
