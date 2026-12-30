import Link from "next/link";
import ConfirmButton from "@/components/ConfirmButton";
import { getAllPostsAdmin } from "@/lib/posts";
import { deletePost } from "@/app/admin/actions";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminPostsPage({
  searchParams
}: {
  searchParams: Promise<{ message?: string; error?: string }>;
}) {
  const params = await searchParams;
  const posts = await getAllPostsAdmin();

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Posts</h1>
        <Link href="/admin/posts/new" className="button primary">New post</Link>
      </div>

      {params.message ? <p className="success">{params.message}</p> : null}
      {params.error ? <p className="error">{params.error}</p> : null}

      <div className="table-wrap panel">
        <table>
          <thead>
            <tr>
              <th>Title</th><th>Status</th>
              <th>Published</th><th>Updated</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id}>
                <td><Link href={`/admin/posts/${post.id}/edit`}>{post.title}</Link></td>
                <td><span className={`badge badge-${post.status}`}>{post.status}</span></td>
                <td>{formatDate(post.published_at)}</td>
                <td>{formatDate(post.updated_at)}</td>
                <td className="actions">
                  <Link href={`/admin/posts/${post.id}/edit`} className="button">Edit</Link>
                  {post.status === "published" && post.published_at && new Date(post.published_at) <= new Date() ? (
                    <Link href={`/post/${post.slug}`} className="button">View</Link>
                  ) : null}
                  <form action={deletePost}>
                    <input type="hidden" name="id" value={post.id} />
                    <ConfirmButton message={`Delete "${post.title}" and its comments? This cannot be undone.`} />
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
