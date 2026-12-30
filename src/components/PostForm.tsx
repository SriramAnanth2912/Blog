import { createPost, updatePost } from "@/app/admin/actions";
import { defaultMetadata } from "@/lib/validation";
import { toDatetimeLocal } from "@/lib/utils";

type PostFormProps = {
  mode: "create" | "edit";
  post?: Record<string, any>;
  errorMessage?: string;
};

export default function PostForm({ mode, post, errorMessage }: PostFormProps) {
  const action = mode === "create" ? createPost : updatePost;

  const metadataValue = post
    ? JSON.stringify(post.metadata ?? {}, null, 2)
    : JSON.stringify(defaultMetadata, null, 2);

  return (
    <form action={action} className="form-grid">
      {mode === "edit" && post ? <input type="hidden" name="id" value={post.id} /> : null}

      {errorMessage ? <p className="error">{errorMessage}</p> : null}

      <label>
        Title
        <input name="title" defaultValue={post?.title ?? ""} required minLength={3} maxLength={200} />
      </label>

      <label>
        Slug
        <input name="slug" defaultValue={post?.slug ?? ""} placeholder="leave-empty-to-generate" />
      </label>

      <label>
        Excerpt
        <textarea name="excerpt" defaultValue={post?.excerpt ?? ""} maxLength={500} rows={3} />
      </label>

      <label>
        Markdown content
        <textarea name="content" defaultValue={post?.content_markdown ?? ""} required minLength={10} rows={18} />
      </label>

      <label>
        Status
        <select name="status" defaultValue={post?.status ?? "draft"}>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </label>

      <label>
        Published at (UTC)
        <input type="datetime-local" name="publishedAt" defaultValue={toDatetimeLocal(post?.published_at)} />
      </label>

      <label>
        Metadata JSON
        <textarea name="metadataJson" defaultValue={metadataValue} rows={14} />
      </label>

      <p>Metadata is stored as JSONB. Keep it valid JSON. Empty optional fields are cleaned automatically.</p>

      <button type="submit" className="primary">
        {mode === "create" ? "Create post" : "Save changes"}
      </button>
    </form>
  );
}
