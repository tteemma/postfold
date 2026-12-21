"use client";
import styled from "@emotion/styled";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BookmarkButton } from "@/frontend/features/bookmark-post";
import type { Post } from "@/shared/contracts";
import { postUrl } from "@/frontend/shared/lib/routes";

export function PostNavigation({
  post,
  discussion = false,
}: {
  post: Post;
  discussion?: boolean;
}) {
  return (
    <Row>
      <Link href={discussion ? postUrl(post.id) : "/"}>
        <ArrowLeft size={18} />
        {discussion ? "Back to post" : "All posts"}
      </Link>
      <BookmarkButton post={post} labelled />
    </Row>
  );
}

const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 25px;
  a {
    display: flex;
    align-items: center;
    gap: 9px;
    color: var(--muted);
    font-size: 15px;
    font-weight: 500;
    min-height: 42px;
  }
  a:hover {
    color: var(--ink);
  }
  @media (max-width: 700px) {
    margin-bottom: 20px;
  }
`;
