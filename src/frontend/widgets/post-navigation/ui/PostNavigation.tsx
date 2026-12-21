"use client";
import styled from "@emotion/styled";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  MessagesSquare,
} from "lucide-react";
import { BookmarkButton } from "@/frontend/features/bookmark-post";
import type { Post } from "@/shared/contracts";
import { commentsUrl, postUrl } from "@/frontend/shared/lib/routes";
import { ButtonLink, NavigationLink } from "@/frontend/shared/ui";

type Neighbors = { previous: number | null; next: number | null };

export function PostNavigation({
  post,
  neighbors,
}: {
  post: Post;
  neighbors?: Neighbors;
}) {
  return (
    <Row aria-label="Post navigation">
      {neighbors ? (
        <>
          <NavigationLink href="/">
            <ArrowLeft size={18} /> All posts
          </NavigationLink>
          <div>
            {neighbors.previous && (
              <NavigationLink
                href={postUrl(neighbors.previous)}
                rel="prev"
                prefetch={false}
                aria-label="Previous post"
              >
                <ChevronLeft size={18} />
                Previous
              </NavigationLink>
            )}
            {neighbors.next && (
              <NavigationLink
                href={postUrl(neighbors.next)}
                rel="next"
                prefetch={false}
                aria-label="Next post"
              >
                Next
                <ChevronRight size={18} />
              </NavigationLink>
            )}
          </div>
        </>
      ) : (
        <>
          <NavigationLink href={postUrl(post.id)}>
            <ArrowLeft size={18} />
            Back to post
          </NavigationLink>
          <BookmarkButton post={post} labelled />
        </>
      )}
    </Row>
  );
}

export function PostActions({ post }: { post: Post }) {
  return (
    <Actions>
      <ButtonLink href={commentsUrl(post.id)}>
        <MessagesSquare size={19} />
        View comments
      </ButtonLink>
      <BookmarkButton post={post} labelled />
    </Actions>
  );
}

const Row = styled.nav`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 18px;
  div {
    display: flex;
    gap: 22px;
  }
  a {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--muted);
    font-size: 15px;
    font-weight: 500;
    min-height: 42px;
  }
  a:hover {
    color: var(--ink);
  }
  @media (max-width: 480px) {
    margin-bottom: 12px;
    div {
      gap: 14px;
    }
    a {
      font-size: 14px;
      gap: 3px;
    }
  }
`;
const Actions = styled.div`
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
  button[data-label] {
    min-height: 46px;
  }
  @media (max-width: 420px) {
    gap: 8px;
    a,
    button[data-label] {
      padding: 0 14px;
      font-size: 14px;
      gap: 7px;
    }
  }
`;
