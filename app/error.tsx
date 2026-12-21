"use client";

import { CloudOff } from "lucide-react";

export default function ErrorPage() {
  return (
    <div className="empty">
      <CloudOff size={36} />
      <h1>Couldn’t load this page</h1>
      <p>Check your connection or try again in a moment.</p>
      <button className="primary" onClick={() => window.location.reload()}>
        Try again
      </button>
    </div>
  );
}
