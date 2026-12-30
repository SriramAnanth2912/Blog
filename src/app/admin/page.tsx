import Link from "next/link";
import { getAdminStats } from "@/lib/posts";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const stats = await getAdminStats();

  return (
    <div className="stack">
      <h1>Admin dashboard</h1>

      <div className="post-list">
        <div className="post-card">
          <h2>Posts</h2>
          <p>Total posts: {stats.posts}</p>
          <p>Published posts: {stats.publishedPosts}</p>
          <Link href="/admin/posts">Manage posts</Link>
        </div>

        <div className="post-card">
          <h2>Comments</h2>
          <p>Total comments: {stats.totalComments}</p>
          <p>Pending comments: {stats.pendingComments}</p>
          <Link href="/admin/comments">Moderate comments</Link>
        </div>
      </div>
    </div>
  );
}
