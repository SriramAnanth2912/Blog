import Link from "next/link";
import { logout } from "@/app/admin/actions";

export default function AdminNav() {
  return (
    <nav className="admin-nav">
      <Link href="/admin">Dashboard</Link>
      <Link href="/admin/posts">Posts</Link>
      <Link href="/admin/posts/new">New post</Link>
      <Link href="/admin/comments">Comments</Link>
      <Link href="/">View site</Link>
      <form action={logout} className="inline-form">
        <button type="submit">Log out</button>
      </form>
    </nav>
  );
}
