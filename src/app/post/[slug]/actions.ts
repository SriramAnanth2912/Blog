"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query } from "@/lib/db";
import { moderateComment } from "@/lib/moderation";
import { hashIp } from "@/lib/utils";

export async function addComment(formData: FormData) {
  const honeypot = String(formData.get("website") ?? "").trim();
  const postId = String(formData.get("post_id") ?? "").trim();

  if (!postId) {
    redirect("/");
  }

  const postRows = await query<{ slug: string }>(
    `select slug from posts where id = $1 and status = 'published' and published_at <= now() limit 1`,
    [postId]
  );

  const post = postRows[0];

  if (!post) {
    redirect("/");
  }

  const slug = post.slug;

  if (honeypot) {
    redirect(`/post/${slug}?comment=blocked`);
  }

  const authorName = String(formData.get("name") ?? "").trim().slice(0, 80);
  const email = String(formData.get("email") ?? "").trim().slice(0, 200);
  const body = String(formData.get("body") ?? "").trim();

  if (authorName.length < 2 || body.length < 3 || body.length > 2000) {
    redirect(`/post/${slug}?comment=invalid`);
  }

  if (email && !/^\S+@\S+\.\S+$/.test(email)) {
    redirect(`/post/${slug}?comment=invalid`);
  }

  const headerList = await headers();

  const forwardedFor = headerList.get("x-forwarded-for") ?? "";
  const ip =
    forwardedFor.split(",")[0]?.trim() || headerList.get("x-real-ip") || "unknown";

  const ipHash = hashIp(ip);
  const userAgent = (headerList.get("user-agent") ?? "").slice(0, 512);

  const rateLimit = Number(process.env.COMMENT_RATE_LIMIT_PER_MINUTE ?? 3);

  const recentComments = await query<{ count: number }>(
    `
      select count(*)::int as count
      from comments
      where ip_hash = $1 and created_at > now() - interval '1 minute'
    `,
    [ipHash]
  );

  if (Number(recentComments[0]?.count ?? 0) >= rateLimit) {
    redirect(`/post/${slug}?comment=limited`);
  }

  const moderation = moderateComment(body, authorName);
  const status = moderation.status;

  await query(
    `
      insert into comments (
        post_id, parent_id, author_name, author_email, body,
        status, moderation, ip_hash, user_agent
      )
      values ($1, null, $2, $3, $4, $5, $6::jsonb, $7, $8)
    `,
    [
      postId, authorName, email || null, body, status,
      JSON.stringify(moderation), ipHash, userAgent || null
    ]
  );

  revalidatePath(`/post/${slug}`);

  if (status === "approved") {
    redirect(`/post/${slug}?comment=approved`);
  }

  if (status === "pending") {
    redirect(`/post/${slug}?comment=pending`);
  }

  redirect(`/post/${slug}?comment=blocked`);
}
