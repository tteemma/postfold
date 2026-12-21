"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Bookmark,
  LayoutGrid,
  List,
  ArrowRight,
  Plus,
  SunMedium,
} from "lucide-react";
import type { Post } from "./api";
import { loadMore } from "./actions";
import Cover from "./cover";

export default function Feed({
  initial,
  saved,
}: {
  initial: { posts: Post[]; more: boolean };
  saved: boolean;
}) {
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState(initial);
  const [bookmarks, setBookmarks] = useState<Post[]>([]);
  const [list, setList] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    function read() {
      try {
        const data = JSON.parse(localStorage.getItem("postfold") || "[]");
        if (Array.isArray(data)) setBookmarks(data);
        setList(localStorage.getItem("postfold-view") === "list");
      } catch {
        setError("Saved posts unavailable.");
      }
    }
    read();
    setReady(true);
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);
  function toggle(post: Post, active: boolean) {
    const next = active
      ? bookmarks.filter((p) => p.id !== post.id)
      : [post, ...bookmarks];
    try {
      localStorage.setItem("postfold", JSON.stringify(next));
      setBookmarks(next);
    } catch {
      setError("Couldn’t save in this browser.");
    }
  }
  async function more() {
    setPending(true);
    setError("");
    const next = await loadMore(page.posts.length).catch(() => null);
    if (next)
      setPage({ posts: [...page.posts, ...next.posts], more: next.more });
    else setError("Couldn’t load posts. Try again.");
    setPending(false);
  }
  const [lead, ...rest] = page.posts;
  const posts = saved ? bookmarks : rest;
  const title = saved ? "Saved posts" : "More posts";

  function card(post: Post, featured = false) {
    const active = bookmarks.some((p) => p.id === post.id);
    return (
      <div className={featured ? "card featured" : "card"} key={post.id}>
        <Link href={"/post-" + post.id} prefetch={false}>
          <Cover
            id={post.id}
            large={featured}
            list={list}
            eager={saved && posts[0] === post}
          />
          <div className="copy">
            {featured && (
              <span className="feature-label">
                <SunMedium size={22} strokeWidth={2.4} /> Featured post
              </span>
            )}
            {featured ? <h1>{post.title}</h1> : <h2>{post.title}</h2>}
            <p>{post.body}</p>
            {featured && (
              <span className="primary read">
                Read post <ArrowRight size={18} />
              </span>
            )}
          </div>
        </Link>
        <button
          className="save circle"
          aria-label={"Save post " + post.id}
          aria-pressed={active}
          disabled={!ready}
          onClick={() => {
            if (saved) {
              const index = posts.indexOf(post);
              const neighbor = posts[index + 1] ?? posts[index - 1];
              const target = neighbor
                ? document.getElementById("save-" + neighbor.id)
                : document.getElementById("feed-title");
              target?.focus({ preventScroll: true });
            }
            toggle(post, active);
          }}
          id={"save-" + post.id}
        >
          <Bookmark size={20} fill={active ? "currentColor" : "none"} />
        </button>
      </div>
    );
  }
  const Title = saved || !lead ? "h1" : "h2";
  return (
    <div className={saved ? "saved-feed" : "feed"}>
      {!saved && lead && card(lead, true)}
      <div className="toolbar">
        <Title id="feed-title" className="ts-title" tabIndex={-1}>
          {title}
        </Title>
        <div className="switch" role="group" aria-label="Post layout">
          {[LayoutGrid, List].map((Icon, i) => (
            <button
              key={i}
              aria-label={i ? "List view" : "Grid view"}
              aria-pressed={list === !!i}
              onClick={() => {
                setList(!!i);
                try {
                  localStorage.setItem("postfold-view", i ? "list" : "grid");
                } catch {
                  /* Preference is optional. */
                }
              }}
            >
              <Icon size={19} />
            </button>
          ))}
        </div>
      </div>
      {saved && ready && !posts.length && (
        <div className="empty">
          <Bookmark size={36} />
          <h2>No saved posts yet</h2>
          <p>Select the bookmark on any post to keep it here.</p>
          <Link className="primary" href="/">
            Browse posts
          </Link>
        </div>
      )}
      <div className={list ? "grid list" : "grid"}>
        {posts.map((post) => card(post))}
      </div>
      <div className="feedback" role="status">
        {error ||
          (!saved && page.posts.length > 12
            ? page.posts.length + " posts loaded"
            : "")}
      </div>
      {page.more && (
        <button
          className="primary more"
          disabled={!ready || pending}
          onClick={more}
        >
          {pending ? "Loading…" : "Show More"} <Plus size={18} />
        </button>
      )}
    </div>
  );
}
