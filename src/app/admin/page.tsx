import Link from "next/link";
import { getAdminStats, getAllPostsAdmin } from "@/lib/posts";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

export default async function AdminDashboardPage() {
  const [stats, posts] = await Promise.all([getAdminStats(), getAllPostsAdmin()]);
  const cards = [
    ["Published", stats.publishedPosts, "/admin/posts"],
    ["All posts", stats.posts, "/admin/posts"],
    ["Comments to review", stats.pendingComments, "/admin/comments"],
    ["All comments", stats.totalComments, "/admin/comments"]
  ] as const;

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Dashboard</h1>
        <Link href="/admin/posts/new" className="button primary">Write a post</Link>
      </div>

      <div className="stats">
        {cards.map(([label, value, href]) => (
          <Link key={label} href={href} className="panel stat">
            <strong>{value}</strong>
            {label}
          </Link>
        ))}
      </div>

      <section className="panel">
        <h2>Recently edited</h2>
        {posts.length === 0 ? <p className="muted">No posts yet. Write your first one.</p> : null}
        {posts.slice(0, 5).map((post) => (
          <Link key={post.id} href={`/admin/posts/${post.id}/edit`} className="row">
            <span>{post.title}</span>
            <span className="muted">{post.status}, {formatDate(post.updated_at)}</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
