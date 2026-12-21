"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bookmark, LayoutGrid, List, ArrowDown } from "lucide-react";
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
  const posts = saved ? bookmarks : page.posts;
  return (
    <>
      <div className="toolbar">
        <h1>{saved ? "Saved posts" : "All posts"}</h1>
        <div className="switch">
          {[LayoutGrid, List].map((Icon, i) => (
            <button
              key={i}
              aria-label={i ? "List view" : "Grid view"}
              aria-pressed={list === !!i}
              onClick={() => setList(!!i)}
            >
              <Icon size={19} />
            </button>
          ))}
        </div>
      </div>
      {saved && !posts.length && (
        <p>Use the bookmark on a post to save it here.</p>
      )}
      <div className={list ? "grid list" : "grid"}>
        {posts.map((post) => {
          const active = bookmarks.some((p) => p.id === post.id);
          return (
            <div className="card" key={post.id}>
              <Link href={"/post-" + post.id} prefetch={false}>
                <Cover id={post.id} />
                <div className="copy">
                  <small>POST #{String(post.id).padStart(2, "0")}</small>
                  <h2>{post.title}</h2>
                  <p>{post.body}</p>
                </div>
              </Link>
              <button
                className="save"
                aria-label={"Save post " + post.id}
                aria-pressed={active}
                onClick={() => toggle(post, active)}
              >
                <Bookmark size={18} fill={active ? "currentColor" : "none"} />
              </button>
            </div>
          );
        })}
      </div>
      <div role="status">
        {error ||
          (!saved && posts.length > 12 ? posts.length + " posts loaded" : "")}
      </div>
      {page.more && (
        <button
          className="primary more"
          disabled={!ready || pending}
          onClick={more}
        >
          {pending ? "Loading…" : "Show More"}
          <ArrowDown size={18} />
        </button>
      )}
    </>
  );
}
