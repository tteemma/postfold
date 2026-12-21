import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import Link from "next/link";
import { Layers, Bookmark } from "lucide-react";
export const metadata = {
  title: "Postfold",
  description: "Browse posts and join the discussion.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <nav>
            <Link href="/" className="brand">
              <Layers size={32} strokeWidth={2.5} />
              Postfold
            </Link>
            <Link href="/">All posts</Link>
            <Link href="/?saved=1">
              <Bookmark size={18} />
              Saved
            </Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
