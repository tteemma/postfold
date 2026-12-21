"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <>
      <h1>Couldn’t load posts</h1>
      <button className="primary" onClick={reset}>
        Try again
      </button>
    </>
  );
}
