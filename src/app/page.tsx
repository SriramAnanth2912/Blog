import Link from "next/link";
import { getPublishedPosts, type Post } from "@/lib/posts";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

function Entry({ post, lead }: { post: Post; lead?: boolean }) {
  const { cover, tags } = post.metadata ?? {};

  return (
    <article className={lead ? "entry lead" : "entry"}>
      <p className="post-meta">{formatDate(post.published_at)}</p>
      <div>
        <h2><Link href={`/post/${post.slug}`}>{post.title}</Link></h2>
        {post.excerpt ? <p>{post.excerpt}</p> : null}
        {Array.isArray(tags) && tags.length > 0 ? (
          <div className="badge-list">
            {tags.map((tag: string) => <span key={tag} className="badge">{tag}</span>)}
          </div>
        ) : null}
      </div>
      {cover?.url ? <img src={cover.url} alt={cover.alt || ""} /> : null}
    </article>
  );
}

export default async function HomePage() {
  const posts = await getPublishedPosts();

  if (posts.length === 0) {
    return (
      <div className="empty">
        <h1>Nothing here yet</h1>
        <p className="muted">The first post is on its way. Check back soon.</p>
      </div>
    );
  }

  const lead = posts.find((post) => post.metadata?.featured) ?? posts[0];
  const rest = posts.filter((post) => post.id !== lead.id);

  return (
    <div>
      <h1 className="sr-only">Latest posts</h1>
      <Entry post={lead} lead />
      {rest.map((post) => <Entry key={post.id} post={post} />)}
    </div>
  );
}
