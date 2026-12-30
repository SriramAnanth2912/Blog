import Link from "next/link";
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
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <h1>Posts</h1>
        <Link href="/admin/posts/new">New post</Link>
      </div>

      {params.message ? <p className="success">{params.message}</p> : null}
      {params.error ? <p className="error">{params.error}</p> : null}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th><th>Slug</th><th>Status</th>
              <th>Published</th><th>Updated</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id}>
                <td>{post.title}</td>
                <td>{post.slug}</td>
                <td>{post.status}</td>
                <td>{formatDate(post.published_at)}</td>
                <td>{formatDate(post.updated_at)}</td>
                <td>
                  <Link href={`/post/${post.slug}`}>View</Link>
                  {" · "}
                  <Link href={`/admin/posts/${post.id}/edit`}>Edit</Link>
                  {" · "}
                  <form action={deletePost} className="inline-form">
                    <input type="hidden" name="id" value={post.id} />
                    <button type="submit" className="danger">Delete</button>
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
