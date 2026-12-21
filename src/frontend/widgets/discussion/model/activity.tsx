"use client";

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { Activity } from "./threads";

type ByPost = Record<number, Activity>;
const empty: Activity = { added: [], liked: {}, replies: {} };
const Context = createContext<
  [ByPost, Dispatch<SetStateAction<ByPost>>] | null
>(null);

// Share only confirmed changes between the reader and the discussion route.
// Names, emails and drafts never go into persistent browser storage.
export function DiscussionProvider({ children }: { children: ReactNode }) {
  const state = useState<ByPost>({});
  return <Context.Provider value={state}>{children}</Context.Provider>;
}

export function useActivity(postId: number) {
  const context = useContext(Context);
  if (!context) throw new Error("Missing DiscussionProvider");
  const [byPost, setByPost] = context;
  function update(change: (prev: Activity) => Activity) {
    setByPost((prev) => ({ ...prev, [postId]: change(prev[postId] ?? empty) }));
  }
  return { activity: byPost[postId] ?? empty, update };
}
