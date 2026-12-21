"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import styled from "@emotion/styled";
import { postSchema, type Post } from "@/shared/contracts";
import { Button } from "@/frontend/shared/ui";

const key = "postfold";

function readBookmarks(): Post[] {
  const raw: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (!Array.isArray(raw)) throw new Error("Invalid bookmarks");
  const valid = new Map<number, Post>();
  for (const entry of raw) {
    const post = postSchema.safeParse(entry);
    if (post.success && !valid.has(post.data.id))
      valid.set(post.data.id, post.data);
  }
  return Array.from(valid.values());
}

type Bookmarks = {
  posts: Post[];
  ready: boolean;
  toggle: (post: Post) => boolean;
};
const Context = createContext<Bookmarks | null>(null);

const Alert = styled.div`
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1;
  display: flex;
  gap: 16px;
  align-items: center;
  width: max-content;
  max-width: 90%;
  background: var(--ink);
  color: var(--paper);
  padding: 14px 20px;
  border-radius: 12px;
  button {
    text-decoration: underline;
  }
`;

export function BookmarksProvider({ children }: { children: ReactNode }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    function sync(event?: StorageEvent) {
      if (event && event.key !== key && event.key !== null) return;
      try {
        setPosts(readBookmarks());
        setError("");
      } catch {
        setError("Saved posts couldn’t be read in this browser.");
      }
      setReady(true);
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function toggle(post: Post) {
    const next = posts.some((p) => p.id === post.id)
      ? posts.filter((p) => p.id !== post.id)
      : [post, ...posts];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setPosts(next);
      setError("");
      return true;
    } catch {
      setError("Couldn’t update saved posts. Check browser storage.");
      return false;
    }
  }
  return (
    <Context.Provider value={{ posts, ready, toggle }}>
      {children}
      {error && (
        <Alert role="alert">
          {error}
          <Button variant="plain" onClick={() => setError("")}>
            Dismiss
          </Button>
        </Alert>
      )}
    </Context.Provider>
  );
}

export function useBookmarks() {
  const value = useContext(Context);
  if (!value) throw new Error("Missing BookmarksProvider");
  return value;
}
