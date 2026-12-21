"use client";
import { useRef } from "react";
import styled from "@emotion/styled";
import { Plus, Bookmark } from "lucide-react";
import type { PostPage } from "@/shared/contracts";
import {
  BookmarkButton,
  useBookmarks,
} from "@/frontend/features/bookmark-post";
import { PostCard } from "@/frontend/entities/post";
import { Button, ButtonLink, EmptyState } from "@/frontend/shared/ui";
import { ViewSwitch } from "./view-switch";
import { useFeed } from "../model";

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 42px 0 24px;
  h1,
  h2 {
    font-size: clamp(26px, 2.8vw, 34px);
    letter-spacing: -0.035em;
    font-weight: 630;
  }
  @media (max-width: 700px) {
    margin: 28px 0 18px;
  }
  .saved-feed & {
    margin-top: 12px;
  }
`;
const Cards = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 40px 26px;
  @media (max-width: 960px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 36px 20px;
  }
  @media (max-width: 640px) {
    grid-template-columns: 100%;
  }
  &[data-view="list"] {
    grid-template-columns: 100%;
    gap: 22px;
  }
`;
const Footer = styled.div`
  margin: 36px auto 0;
  color: var(--muted);
  text-align: center;
  button {
    margin: 18px auto 0;
  }
`;

export function PostFeed({
  initial,
  saved,
}: {
  initial: PostPage;
  saved: boolean;
}) {
  const { page, ready, pending, error, more, view, changeView } =
    useFeed(initial);
  const bookmarks = useBookmarks();
  const [lead, ...rest] = page.posts;
  const posts = saved ? bookmarks.posts : rest;
  const heading = useRef<HTMLHeadingElement>(null);
  const cards = useRef<HTMLDivElement>(null);
  const Title = saved || !lead ? "h1" : "h2";

  function onRemoved(index: number) {
    const buttons = cards.current?.querySelectorAll("button");
    const target =
      buttons?.[index + 1] ?? buttons?.[index - 1] ?? heading.current;
    target?.focus({ preventScroll: true });
  }
  return (
    <div className={saved ? "saved-feed" : "feed"}>
      {!saved && lead && (
        <PostCard
          post={lead}
          view="featured"
          action={<BookmarkButton post={lead} />}
        />
      )}
      <Toolbar>
        <Title ref={heading} tabIndex={-1}>
          {saved ? "Saved posts" : "More posts"}
        </Title>
        <ViewSwitch view={view} onChange={changeView} />
      </Toolbar>
      {saved && bookmarks.ready && !posts.length && (
        <EmptyState>
          <Bookmark size={36} />
          <h2>No saved posts yet</h2>
          <p>Select the bookmark on any post to keep it here.</p>
          <ButtonLink href="/">Browse posts</ButtonLink>
        </EmptyState>
      )}
      <Cards data-view={view} ref={cards}>
        {posts.map((post, index) => (
          <PostCard
            key={post.id}
            post={post}
            view={view}
            eager={saved && index === 0}
            action={
              <BookmarkButton
                post={post}
                onRemove={saved ? () => onRemoved(index) : undefined}
              />
            }
          />
        ))}
      </Cards>
      {!saved && (
        <Footer>
          <div role="status">
            {error ||
              (page.posts.length > initial.posts.length
                ? page.posts.length + " posts loaded"
                : "")}
          </div>
          {page.more && (
            <Button disabled={!ready || pending} onClick={more}>
              {pending ? "Loading…" : "Show More"}
              <Plus size={18} />
            </Button>
          )}
        </Footer>
      )}
    </div>
  );
}
