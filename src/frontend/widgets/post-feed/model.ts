import { useEffect, useState } from "react";
import type { PostPage } from "@/shared/contracts";
import { loadMore } from "@/server/posts/actions";
export type View = "list" | "grid";

export function useFeed(initial: PostPage) {
  const [page, setPage] = useState(initial);
  const [view, setView] = useState<View>("grid");
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    function read() {
      try {
        setView(
          localStorage.getItem("postfold-view") === "list" ? "list" : "grid",
        );
      } catch {
        /* Default to grid. */
      }
    }
    read();
    setReady(true);
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);
  function changeView(next: View) {
    setView(next);
    try {
      localStorage.setItem("postfold-view", next);
    } catch {
      /* Keep the current view in memory. */
    }
  }
  async function more() {
    if (pending || !page.more) return;
    setPending(true);
    setError("");
    const next = await loadMore(page.posts.length).catch(() => null);
    if (next)
      setPage({ posts: [...page.posts, ...next.posts], more: next.more });
    else setError("Couldn’t load posts. Try again.");
    setPending(false);
  }
  return { page, ready, pending, error, more, view, changeView };
}
