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

export type SaveState = { ok?: boolean; error?: string };

// Returns errors instead of redirecting, so the editor keeps what was typed.
export async function savePost(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");

  try {
    const input = parsePostFormData(formData);
    const values = [
      input.slug, input.title, input.excerpt, input.content,
      JSON.stringify(input.metadata ?? {}), input.status,
      input.publishedAt ? input.publishedAt.toISOString() : null
    ];

    const rows = id
      ? await query(
          `update posts set slug = $1, title = $2, excerpt = $3, content_markdown = $4,
             metadata = $5::jsonb, status = $6, published_at = $7
           where id = $8 returning id`,
          [...values, id]
        )
      : await query(
          `insert into posts (slug, title, excerpt, content_markdown, metadata, status, published_at)
           values ($1, $2, $3, $4, $5::jsonb, $6, $7) returning id`,
          values
        );

    if (rows.length === 0) return { error: "This post no longer exists." };

    revalidatePath("/");
    revalidatePath("/admin/posts");
    revalidatePath(`/post/${input.slug}`);
    return { ok: true };
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return { error: "Another post already uses this link. Change the slug and save again." };
    }
    return { error: getErrorMessage(error) };
  }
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
