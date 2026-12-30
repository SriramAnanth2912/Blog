import Link from "next/link";

export default function NotFound() {
  return (
    <div className="stack">
      <h1>Not found</h1>
      <p>The page you are looking for does not exist.</p>
      <Link href="/">Back to home</Link>
    </div>
  );
}
