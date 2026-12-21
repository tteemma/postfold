import "./font/font.css";
import "@/frontend/app/styles/base.css";
import { Suspense } from "react";
import { EmotionRegistry } from "@/frontend/app/providers/emotion-registry";
import { BookmarksProvider } from "@/frontend/features/bookmark-post";
import { Header } from "@/frontend/widgets/header";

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
        <EmotionRegistry>
          <BookmarksProvider>
            <Suspense fallback={null}>
              <Header />
            </Suspense>
            <main>{children}</main>
          </BookmarksProvider>
        </EmotionRegistry>
      </body>
    </html>
  );
}
