"use client";
import { ArrowRight, SunMedium } from "lucide-react";
import { useRef, type ReactNode } from "react";
import type { Post } from "@/shared/contracts";
import { postUrl } from "@/frontend/shared/lib/routes";
import { ActionLabel, NavigationLink } from "@/frontend/shared/ui";
import { Cover, rememberPreview } from "./cover";
import { Card } from "./card-styles";

type Props = {
  post: Post;
  view: "featured" | "grid" | "list";
  eager?: boolean;
  action: ReactNode;
};
export function PostCard({ post, view, eager, action }: Props) {
  const image = useRef<HTMLImageElement>(null);
  const featured = view === "featured";
  return (
    <Card className={"card " + view}>
      <NavigationLink
        href={postUrl(post.id)}
        prefetch={false}
        onNavigate={() => rememberPreview(post.id, image.current)}
      >
        <Cover
          ref={image}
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
      </NavigationLink>
      {action}
    </Card>
  );
}
