"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/admin/actions";

const LINKS = [
  ["/admin", "Dashboard"],
  ["/admin/posts", "Posts"],
  ["/admin/posts/new", "New post"],
  ["/admin/comments", "Comments"]
];

export default function AdminNav() {
  const path = usePathname();

  return (
    <nav className="admin-nav" aria-label="Admin">
      {LINKS.map(([href, text]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{text}</Link>
      ))}
      <form action={logout}>
        <button type="submit">Log out</button>
      </form>
    </nav>
  );
}
