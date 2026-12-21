import "./font/font.css";
import "./style.css";
import Link from "next/link";
import { Bookmark, Newspaper } from "lucide-react";
import ThemeToggle from "./theme-toggle";

export const metadata = {
  title: "Postfold",
  description: "Browse posts and join the discussion.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try { if (localStorage.getItem('postfold-theme') === 'dark') document.documentElement.dataset.theme = 'dark' } catch {}",
          }}
        />
      </head>
      <body>
        <header>
          <nav aria-label="Main">
            <Link href="/" className="brand">
              <svg
                aria-hidden="true"
                viewBox="0 0 36 36"
                width="36"
                height="36"
                fill="currentColor"
              >
                <path d="M1 10 18 2l17 8-17 8zM1 18l5.5-2.6L18 21l11.5-5.6L35 18l-17 8zM1 26l5.5-2.6L18 29l11.5-5.6L35 26l-17 8z" />
              </svg>
              Postfold
            </Link>
            <Link className="all-link" href="/">
              <Newspaper size={18} />
              All posts
            </Link>
            <Link className="saved-link" href="/?saved=1">
              <Bookmark size={18} />
              Saved
            </Link>
            <ThemeToggle />
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
