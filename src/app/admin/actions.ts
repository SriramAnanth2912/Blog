"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { destroyAdminSession, requireAdmin } from "@/lib/auth";
import { parsePostFormData } from "@/lib/validation";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export async function logout() {
  await requireAdmin();
  await destroyAdminSession();
  redirect("/login");
}

export async function createPost(formData: FormData) {
  await requireAdmin();

  let input;

  try {
    input = parsePostFormData(formData);
  } catch (error) {
    redirect(`/admin/posts/new?error=${encodeURIComponent(getErrorMessage(error))}`);
    return;
  }

  const existing = await query<{ id: string }>(
    `select id from posts where slug = $1 limit 1`,
    [input.slug]
  );

  if (existing.length > 0) {
    redirect("/admin/posts/new?error=A post with this slug already exists.");
    return;
  }

  await query(
    `
      insert into posts (slug, title, excerpt, content_markdown, metadata, status, published_at)
      values ($1, $2, $3, $4, $5::jsonb, $6, $7)
    `,
    [
      input.slug, input.title, input.excerpt, input.content,
      JSON.stringify(input.metadata ?? {}), input.status,
      input.publishedAt ? input.publishedAt.toISOString() : null
    ]
  );

  revalidatePath("/");
  revalidatePath("/admin/posts");

  redirect("/admin/posts?message=Post created.");
}

export async function updatePost(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");

  if (!id) {
    redirect("/admin/posts");
    return;
  }

  let input;

  try {
    input = parsePostFormData(formData);
  } catch (error) {
    redirect(`/admin/posts/${id}/edit?error=${encodeURIComponent(getErrorMessage(error))}`);
    return;
  }

  const existing = await query<{ id: string }>(
    `select id from posts where slug = $1 and id <> $2 limit 1`,
    [input.slug, id]
  );

  if (existing.length > 0) {
    redirect(`/admin/posts/${id}/edit?error=Another post already uses this slug.`);
    return;
  }

  await query(
    `
      update posts
      set slug = $2, title = $3, excerpt = $4, content_markdown = $5,
          metadata = $6::jsonb, status = $7, published_at = $8, updated_at = now()
      where id = $1
    `,
    [
      id, input.slug, input.title, input.excerpt, input.content,
      JSON.stringify(input.metadata ?? {}), input.status,
      input.publishedAt ? input.publishedAt.toISOString() : null
    ]
  );

  revalidatePath("/");
  revalidatePath("/admin/posts");
  revalidatePath(`/post/${input.slug}`);

  redirect("/admin/posts?message=Post updated.");
}

export async function deletePost(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");

  if (!id) {
    redirect("/admin/posts");
    return;
  }

  const rows = await query<{ slug: string }>(`select slug from posts where id = $1 limit 1`, [id]);
  const slug = rows[0]?.slug;

  await query(`delete from posts where id = $1`, [id]);

  revalidatePath("/");
  revalidatePath("/admin/posts");

  if (slug) {
    revalidatePath(`/post/${slug}`);
  }

  redirect("/admin/posts?message=Post deleted.");
}

export async function setCommentStatus(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");

  const allowedStatuses = ["approved", "pending", "spam", "removed"];

  if (!id || !allowedStatuses.includes(status)) {
    redirect("/admin/comments?error=Invalid comment status.");
    return;
  }

  const rows = await query<{ slug: string }>(
    `select p.slug from comments c join posts p on p.id = c.post_id where c.id = $1 limit 1`,
    [id]
  );

  const slug = rows[0]?.slug;

  await query(`update comments set status = $2, updated_at = now() where id = $1`, [id, status]);

  if (slug) {
    revalidatePath(`/post/${slug}`);
  }

  revalidatePath("/admin/comments");

  redirect("/admin/comments?message=Comment updated.");
}

export async function deleteComment(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");

  if (!id) {
    redirect("/admin/comments");
    return;
  }

  const rows = await query<{ slug: string }>(
    `select p.slug from comments c join posts p on p.id = c.post_id where c.id = $1 limit 1`,
    [id]
  );

  const slug = rows[0]?.slug;

  await query(`delete from comments where id = $1`, [id]);

  if (slug) {
    revalidatePath(`/post/${slug}`);
  }

  revalidatePath("/admin/comments");

  redirect("/admin/comments?message=Comment deleted.");
}
