import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedPostBySlug } from "@/lib/posts";
import { getApprovedComments } from "@/lib/comments";
import { formatDate, readingTime } from "@/lib/utils";
import Markdown from "@/components/Markdown";
import { addComment } from "./actions";

export const dynamic = "force-dynamic";

type RouteParams = {
  params: Promise<{ slug: string }>;
};

type PageProps = RouteParams & {
  searchParams: Promise<{ comment?: string }>;
};

export async function generateMetadata({ params }: RouteParams): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);

  if (!post) {
    return { title: "Post not found" };
  }

  const metadata = post.metadata ?? {};
  const seo = metadata.seo ?? {};

  const title = seo.title || post.title;
  const description = seo.description || post.excerpt;

  const images: string[] = [];

  if (seo.ogImage) {
    images.push(seo.ogImage);
  } else if (metadata.cover?.url) {
    images.push(metadata.cover.url);
  }

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime: post.published_at ? new Date(post.published_at).toISOString() : undefined,
      images
    },
    twitter: { card: seo.twitterCard ?? "summary_large_image", title, description },
    alternates: { canonical: metadata.canonicalUrl || `/post/${slug}` }
  };
}

const NOTICES: Record<string, { className: string; text: string }> = {
  approved: { className: "success notice", text: "Thanks! Your comment was published." },
  pending: { className: "info notice", text: "Thanks! Your comment is pending moderation." },
  blocked: { className: "error notice", text: "Your comment was blocked by moderation." },
  invalid: { className: "error notice", text: "Please provide a valid name and comment." },
  limited: { className: "error notice", text: "You are commenting too quickly. Please try again later." }
};

export default async function PostPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const comments = await getApprovedComments(post.id);
  const query = await searchParams;

  const metadata = post.metadata ?? {};
  const cover = metadata.cover ?? null;
  const tags = Array.isArray(metadata.tags) ? metadata.tags : [];
  const categories = Array.isArray(metadata.categories) ? metadata.categories : [];

  const minutes = readingTime(post.content_markdown ?? "");
  const notice = query.comment ? NOTICES[query.comment] : null;

  return (
    <article className="article stack">
      <header className="article-header stack">
        <Link href="/">All posts</Link>
        <h1 className="article-title">{post.title}</h1>
        <p className="post-meta">
          {formatDate(post.published_at)} · {minutes} min read
        </p>
        {post.excerpt ? <p className="article-excerpt">{post.excerpt}</p> : null}
        {cover?.url ? (
          <img src={cover.url} alt={cover.alt || post.title} className="cover-image" />
        ) : null}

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
      </header>

      <Markdown content={post.content_markdown ?? ""} />

      <section className="comments stack" id="comments">
        <h2>Comments ({comments.length})</h2>

        {notice ? <p className={notice.className}>{notice.text}</p> : null}

        <form action={addComment} className="form-grid">
          <input type="hidden" name="post_id" value={post.id} />
          <input
            type="text"
            name="website"
            className="honeypot"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />
          <label>
            Name
            <input type="text" name="name" required minLength={2} maxLength={80} />
          </label>
          <label>
            Email <span>(optional, not published)</span>
            <input type="email" name="email" maxLength={200} />
          </label>
          <label>
            Comment
            <textarea name="body" required minLength={3} maxLength={2000} rows={5} />
          </label>
          <button type="submit" className="primary">Post comment</button>
        </form>

        <div className="stack">
          {comments.length === 0 ? (
            <p>No comments yet. Start the conversation.</p>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="comment">
                <p className="comment-meta">
                  <strong>{comment.author_name}</strong> · {formatDate(comment.created_at)}
                </p>
                <p>{comment.body}</p>
              </div>
            ))
          )}
        </div>
      </section>
    </article>
  );
}
