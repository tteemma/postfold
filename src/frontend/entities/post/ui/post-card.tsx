"use client";
import Link from "next/link";
import { ArrowRight, SunMedium } from "lucide-react";
import type { ReactNode } from "react";
import type { Post } from "@/shared/contracts";
import { postUrl } from "@/frontend/shared/lib/routes";
import { ActionLabel } from "@/frontend/shared/ui";
import { Cover } from "./cover";
import { Card } from "./card-styles";

type Props = {
  post: Post;
  view: "featured" | "grid" | "list";
  eager?: boolean;
  action: ReactNode;
};
export function PostCard({ post, view, eager, action }: Props) {
  const featured = view === "featured";
  return (
    <Card className={"card " + view}>
      <Link href={postUrl(post.id)} prefetch={false}>
        <Cover
          id={post.id}
          large={featured}
          list={view === "list"}
          eager={eager}
        />
        <div className="copy">
          {featured ? (
            <>
              <span className="feature-label">
                <SunMedium size={22} strokeWidth={2.4} />
                Featured post
              </span>
              <h1>{post.title}</h1>
            </>
          ) : (
            <h2>{post.title}</h2>
          )}
          <p>{post.body}</p>
          {featured && (
            <ActionLabel className="read">
              Read post <ArrowRight size={18} />
            </ActionLabel>
          )}
        </div>
      </Link>
      {action}
    </Card>
  );
}
