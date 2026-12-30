import { query } from "./db";

export type PublicComment = {
  id: string;
  author_name: string;
  body: string;
  created_at: string;
};

export type AdminComment = {
  id: string;
  author_name: string;
  body: string;
  status: string;
  created_at: string;
  moderation: Record<string, any>;
  post_title: string;
  post_slug: string;
};

export async function getApprovedComments(postId: string): Promise<PublicComment[]> {
  return query<PublicComment>(
    `
      select id, author_name, body, created_at
      from comments
      where post_id = $1 and status = 'approved'
      order by created_at asc
      limit 500
    `,
    [postId]
  );
}

export async function getAdminComments(): Promise<AdminComment[]> {
  return query<AdminComment>(`
    select c.id, c.author_name, c.body, c.status, c.created_at, c.moderation,
           p.title as post_title, p.slug as post_slug
    from comments c
    join posts p on p.id = c.post_id
    order by c.created_at desc
    limit 200
  `);
}
