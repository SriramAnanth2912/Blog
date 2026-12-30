import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Next Neon Blog", template: "%s | Next Neon Blog" },
  description:
    "A Next.js blog using Neon PostgreSQL, Markdown content, JSON metadata, and moderated comments."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="header">
          <div className="container header-inner">
            <Link href="/" className="site-title">Next Neon Blog</Link>
            <nav className="nav">
              <Link href="/">Home</Link>
              <Link href="/admin">Admin</Link>
            </nav>
          </div>
        </header>

        <main className="main">
          <div className="container">{children}</div>
        </main>

        <footer className="footer">
          <div className="container">Built with Next.js, Neon, Markdown, and JSON metadata.</div>
        </footer>
      </body>
    </html>
  );
}
