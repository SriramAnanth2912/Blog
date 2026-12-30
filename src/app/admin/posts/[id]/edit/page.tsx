import { notFound } from "next/navigation";
import { getPostById } from "@/lib/posts";
import PostForm from "@/components/PostForm";

export const dynamic = "force-dynamic";

export default async function EditPostPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;

  const post = await getPostById(id);

  if (!post) {
    notFound();
  }

  return (
    <div className="stack">
      <h1>Edit post</h1>
      <PostForm mode="edit" post={post} errorMessage={query.error} />
    </div>
  );
}
