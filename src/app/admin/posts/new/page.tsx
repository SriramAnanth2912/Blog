import PostForm from "@/components/PostForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "New post" };

export default function NewPostPage() {
  return (
    <div className="stack">
      <h1>New post</h1>
      <PostForm />
    </div>
  );
}
