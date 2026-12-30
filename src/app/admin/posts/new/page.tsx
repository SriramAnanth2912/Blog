import PostForm from "@/components/PostForm";

export const dynamic = "force-dynamic";

export default async function NewPostPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="stack">
      <h1>New post</h1>
      <PostForm mode="create" errorMessage={params.error} />
    </div>
  );
}
