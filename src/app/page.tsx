import Link from "next/link";
import { getPublishedPosts } from "@/lib/posts";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const posts = await getPublishedPosts();

  if (posts.length === 0) {
    return (
      <div className="stack">
        <h1>Welcome to your blog</h1>
        <p>No published posts yet.</p>
        <p>
          Go to <Link href="/admin">/admin</Link>, log in, and create your first post.
        </p>
      </div>
    );
  }

  return (
    <div className="stack">
      <h1>Latest posts</h1>

      <div className="post-list">
        {posts.map((post) => {
          const metadata = post.metadata ?? {};
          const tags = Array.isArray(metadata.tags) ? metadata.tags : [];
          const categories = Array.isArray(metadata.categories) ? metadata.categories : [];

          return (
            <article key={post.id} className="post-card">
              <h2>
                <Link href={`/post/${post.slug}`}>{post.title}</Link>
              </h2>
              <p className="post-meta">{formatDate(post.published_at)}</p>
              {post.excerpt ? <p>{post.excerpt}</p> : null}

              {tags.length > 0 || categories.length > 0 ? (
                <div className="badge-list">
                  {categories.map((category: string) => (
                    <span key={`category-${category}`} className="badge">{category}</span>
                  ))}
                  {tags.map((tag: string) => (
                    <span key={`tag-${tag}`} className="badge">#{tag}</span>
                  ))}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
