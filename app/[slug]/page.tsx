import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessagesSquare } from "lucide-react";
import { getPost, getComments } from "../api";
import Cover from "../cover";
import Discussion from "../discussion";

export default async function Detail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const match = /^post-([1-9]\d*)(-comments)?$/.exec(slug);
  if (!match || !Number.isSafeInteger(Number(match[1]))) notFound();
  const id = Number(match[1]);
  const discussion = !!match[2];
  const [post, comments] = await Promise.all([
    getPost(id),
    discussion ? getComments(id) : null,
  ]);
  return (
    <article>
      <Link className="back" href={discussion ? "/post-" + id : "/"}>
        <ArrowLeft size={18} />
        {discussion ? "Back to post" : "All posts"}
      </Link>
      {!discussion && <Cover id={id} />}
      <small>POST #{id}</small>
      <h1>{post.title}</h1>
      {comments ? (
        <Discussion key={id} id={id} comments={comments} />
      ) : (
        <>
          {" "}
          <p>{post.body}</p>
          <Link className="primary" href={"/post-" + id + "-comments"}>
            <MessagesSquare size={20} />
            View comments
          </Link>
        </>
      )}
    </article>
  );
}
