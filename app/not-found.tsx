import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="empty">
      <FileQuestion size={36} />
      <h1>Post not found</h1>
      <p>Check the address or pick another post from the feed.</p>
      <Link href="/" className="primary">
        Browse posts
      </Link>
    </div>
  );
}
