import { query } from "./db";

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content_markdown?: string;
  metadata: Record<string, any>;
  status: string;
  published_at: string | null;
  created_at?: string;
  updated_at?: string;
};

export type AdminPostListItem = {
  id: string;
  slug: string;
  title: string;
  status: string;
  published_at: string | null;
  updated_at: string;
};

export async function getPublishedPosts(): Promise<Post[]> {
  return query<Post>(`
    select id, slug, title, excerpt, metadata, published_at
    from posts
    where status = 'published' and published_at <= now()
    order by published_at desc
    limit 100
  `);
}

export async function getPublishedPostBySlug(slug: string): Promise<Post | null> {
  const rows = await query<Post>(
    `
      select id, slug, title, excerpt, content_markdown, metadata, status,
             published_at, created_at, updated_at
      from posts
      where slug = $1 and status = 'published' and published_at <= now()
      limit 1
    `,
    [slug]
  );

  return rows[0] ?? null;
}

export async function getPostById(id: string): Promise<Post | null> {
  const rows = await query<Post>(
    `
      select id, slug, title, excerpt, content_markdown, metadata, status,
             published_at, created_at, updated_at
      from posts
      where id = $1
      limit 1
    `,
    [id]
  );

  return rows[0] ?? null;
}

export async function getAllPostsAdmin(): Promise<AdminPostListItem[]> {
  return query<AdminPostListItem>(`
    select id, slug, title, status, published_at, updated_at
    from posts
    order by updated_at desc
    limit 200
  `);
}

export async function getAdminStats() {
  const [posts, publishedPosts, pendingComments, totalComments] = await Promise.all([
    query<{ count: number }>(`select count(*)::int as count from posts`),
    query<{ count: number }>(
      `select count(*)::int as count from posts where status = 'published' and published_at <= now()`
    ),
    query<{ count: number }>(
      `select count(*)::int as count from comments where status = 'pending'`
    ),
    query<{ count: number }>(`select count(*)::int as count from comments`)
  ]);

  return {
    posts: Number(posts[0]?.count ?? 0),
    publishedPosts: Number(publishedPosts[0]?.count ?? 0),
    pendingComments: Number(pendingComments[0]?.count ?? 0),
    totalComments: Number(totalComments[0]?.count ?? 0)
  };
}
