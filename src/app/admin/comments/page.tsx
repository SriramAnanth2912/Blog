import Link from "next/link";
import ConfirmButton from "@/components/ConfirmButton";
import { getAdminComments } from "@/lib/comments";
import { deleteComment, setCommentStatus } from "@/app/admin/actions";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_BUTTONS = [
  ["approved", "Approve"],
  ["pending", "Mark pending"],
  ["spam", "Mark spam"]
];

export default async function AdminCommentsPage({
  searchParams
}: {
  searchParams: Promise<{ message?: string; error?: string }>;
}) {
  const params = await searchParams;
  const comments = await getAdminComments();

  return (
    <div className="stack">
      <h1>Comments</h1>

      {params.message ? <p className="success">{params.message}</p> : null}
      {params.error ? <p className="error">{params.error}</p> : null}

      {comments.length === 0 ? (
        <p>No comments yet.</p>
      ) : (
        <div className="stack">
          {comments.map((comment) => {
            const flags = Array.isArray(comment.moderation?.flags)
              ? comment.moderation.flags
              : [];

            return (
              <div key={comment.id} className="comment">
                <p className="comment-meta">
                  <strong>{comment.author_name}</strong> · {formatDate(comment.created_at)} ·{" "}
                  <span className={`badge badge-${comment.status}`}>{comment.status}</span>
                </p>
                <p>
                  On post: <Link href={`/post/${comment.post_slug}`}>{comment.post_title}</Link>
                </p>
                <p>{comment.body}</p>

                {flags.length > 0 ? <p className="error">Flags: {flags.join(", ")}</p> : null}

                <div>
                  {STATUS_BUTTONS.map(([status, text]) => (
                    <form key={status} action={setCommentStatus} className="inline-form">
                      <input type="hidden" name="id" value={comment.id} />
                      <input type="hidden" name="status" value={status} />
                      <button type="submit">{text}</button>
                    </form>
                  ))}
                  <form action={deleteComment} className="inline-form">
                    <input type="hidden" name="id" value={comment.id} />
                    <ConfirmButton message="Delete this comment? This cannot be undone." />
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
