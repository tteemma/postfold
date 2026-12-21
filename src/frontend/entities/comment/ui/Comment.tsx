import type { ReactNode } from "react";
import styled from "@emotion/styled";
import type { CommentData } from "@/shared/contracts";

export function Comment({
  comment,
  hidden,
  children,
}: {
  comment: CommentData;
  hidden?: boolean;
  children?: ReactNode;
}) {
  return (
    <Entry hidden={hidden}>
      <Byline>
        <Avatar data-color={comment.email.charCodeAt(0) % 3} aria-hidden="true">
          {comment.email[0]}
        </Avatar>
        <div>
          <strong>{comment.name}</strong>
          <div>{comment.email}</div>
        </div>
      </Byline>
      <Body>{comment.body}</Body>
      {children}
    </Entry>
  );
}

const Entry = styled.section`
  padding: 22px 0 16px;
  overflow-wrap: anywhere;
  & + & {
    border-top: 1px solid var(--line);
  }
`;

const Byline = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 14px;
  color: var(--muted);
  strong {
    display: block;
    color: var(--ink);
    font-size: 17px;
    margin-bottom: 3px;
    font-weight: 620;
  }
`;

const Avatar = styled.span`
  display: grid;
  place-items: center;
  border-radius: 50%;
  width: 46px;
  height: 46px;
  flex: none;
  text-transform: uppercase;
  font-weight: 620;
  font-size: 18px;
  background: #ffdec7;
  color: #7e350f;
  &[data-color="1"] {
    background: #cee8e2;
    color: #1c554e;
  }
  &[data-color="0"] {
    background: #dbe7f9;
    color: #365273;
  }
`;

const Body = styled.p`
  margin: 13px 0 0 60px;
  white-space: pre-line;
  line-height: 1.65;
  @media (max-width: 700px) {
    margin-left: 0;
  }
`;
