"use client";
import { useEffect, useState } from "react";
import type { CommentData } from "./api";
import { publish } from "./actions";

export default function Discussion({
  id,
  comments,
}: {
  id: number;
  comments: CommentData[];
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [items, setItems] = useState(comments);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  return (
    <>
      <h2>
        Comments <span>{items.length}</span>
      </h2>
      <form
        method="post"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          if (pending) return;
          setPending(true);
          setStatus("");
          const item = await publish(id, new FormData(form)).catch(() => null);
          setPending(false);
          if (!item) {
            setStatus("Could not post. Check your details and try again.");
            return;
          }
          setItems((prev) => [item, ...prev]);
          form.reset();
          setStatus("Comment posted.");
        }}
      >
        <label>
          Name
          <input
            name="name"
            required
            maxLength={100}
            pattern=".*\S.*"
            disabled={!ready || pending}
          />
        </label>
        <label>
          Email
          <input
            type="email"
            required
            name="email"
            maxLength={254}
            disabled={!ready || pending}
          />
        </label>
        <label>
          Comment
          <textarea
            placeholder="Join the discussion…"
            required
            name="body"
            maxLength={2000}
            disabled={!ready || pending}
          />
        </label>
        <div className="form-actions">
          <button className="primary" disabled={!ready || pending}>
            {pending ? "Posting…" : "Post comment"}
          </button>
          <span role="status">{status}</span>
        </div>
      </form>
      {items.map((item, index) => (
        <section key={items.length - index}>
          <div className="byline">
            <span aria-hidden="true" className="avatar">
              {item.email[0]}
            </span>
            <div>
              <strong>{item.name}</strong>
              <div>{item.email}</div>
            </div>
          </div>
          <p>{item.body}</p>
        </section>
      ))}
    </>
  );
}
