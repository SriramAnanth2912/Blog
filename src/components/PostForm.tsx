"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useState } from "react";
import { savePost, type SaveState } from "@/app/admin/actions";
import { slugify, toDatetimeLocal } from "@/lib/text";
import Markdown from "./Markdown";

const list = (v: unknown) => (Array.isArray(v) ? v.join(", ") : "");
const split = (v: string) => v.split(",").map((x) => x.trim()).filter(Boolean);

function initialValues(post?: Record<string, any>) {
  // Keys with their own field are pulled out; the rest stays editable as JSON.
  const { tags, categories, featured, cover, seo, ...rest } = post?.metadata ?? { author: { name: "Sriram Ananth" }, language: "en" };
  const { url, alt, ...coverRest } = cover ?? {};
  const { title: seoTitle, description, ...seoRest } = seo ?? {};
  if (Object.keys(coverRest).length) rest.cover = coverRest;
  if (Object.keys(seoRest).length) rest.seo = seoRest;

  return {
    title: String(post?.title ?? ""),
    slug: String(post?.slug ?? ""),
    excerpt: String(post?.excerpt ?? ""),
    content: String(post?.content_markdown ?? ""),
    when: post?.published_at ? new Date(post.published_at).toISOString() : "",
    tags: list(tags),
    categories: list(categories),
    featured: featured === true,
    coverUrl: String(url ?? ""),
    coverAlt: String(alt ?? ""),
    seoTitle: String(seoTitle ?? ""),
    seoDescription: String(description ?? ""),
    extra: JSON.stringify(rest, null, 2)
  };
}

export default function PostForm({ post }: { post?: Record<string, any> }) {
  const router = useRouter();
  const [state, dispatch, pending] = useActionState<SaveState, FormData>(savePost, {});
  const [initial] = useState(() => initialValues(post));
  const [f, setF] = useState(initial);
  const [backup, setBackup] = useState<typeof initial | null>(null);
  const [mounted, setMounted] = useState(false);
  const [preview, setPreview] = useState(false);
  const [jsonError, setJsonError] = useState("");
  const key = `draft:${post?.id ?? "new"}`;
  const status = post?.status ?? "draft";

  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved && saved !== JSON.stringify(initial)) setBackup(JSON.parse(saved));
    } catch {}
    setMounted(true);
  }, [key, initial]);

  // Survives an expired session, a closed tab or a crash. Paused while a restore is offered.
  useEffect(() => {
    if (!mounted || backup || state.ok) return;
    const now = JSON.stringify(f);
    try {
      if (now === JSON.stringify(initial)) localStorage.removeItem(key);
      else localStorage.setItem(key, now);
    } catch {}
  }, [f, mounted, backup, state, initial, key]);

  useEffect(() => {
    if (!state.ok) return;
    try { localStorage.removeItem(key); } catch {}
    router.push("/admin/posts?message=Post saved.");
    router.refresh();
  }, [state, key, router]);

  const set = (name: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((old) => ({ ...old, [name]: e.target.value }));

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const button = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    let meta: Record<string, any>;
    try {
      meta = JSON.parse(f.extra || "{}");
    } catch {
      setJsonError("The extra metadata is not valid JSON. Your text is still here.");
      return;
    }
    setJsonError("");
    meta.tags = split(f.tags);
    meta.categories = split(f.categories);
    meta.featured = f.featured;
    meta.cover = { ...meta.cover, url: f.coverUrl.trim(), alt: f.coverAlt.trim() };
    meta.seo = { ...meta.seo, title: f.seoTitle.trim(), description: f.seoDescription.trim() };

    const data = new FormData();
    if (post) data.set("id", post.id);
    for (const name of ["title", "slug", "excerpt", "content"] as const) data.set(name, f[name]);
    data.set("publishedAt", f.when);
    data.set("status", button?.value || status);
    data.set("metadataJson", JSON.stringify(meta));
    startTransition(() => dispatch(data));
  }

  const scheduled = mounted && f.when !== "" && new Date(f.when) > new Date();
  const error = jsonError || state.error;

  return (
    <form
      onSubmit={submit}
      className="editor"
      // Enter in a one-line field must not publish by accident.
      onKeyDown={(e) => { if (e.key === "Enter" && e.target instanceof HTMLInputElement) e.preventDefault(); }}
    >
      <div className="stack">
        {backup ? (
          <div className="notice info">
            You have unsaved edits from earlier.{" "}
            <button type="button" onClick={() => { setF(backup); setBackup(null); }}>Restore them</button>{" "}
            <button type="button" onClick={() => setBackup(null)}>Discard</button>
          </div>
        ) : null}

        <input className="title-input" aria-label="Title" placeholder="Post title" value={f.title} onChange={set("title")} required minLength={3} maxLength={200} />

        <div className="tabs">
          <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>Write</button>
          <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>Preview</button>
          <span className="muted">{f.content.split(/\s+/).filter(Boolean).length} words</span>
        </div>
        {preview ? (
          <div className="panel preview"><Markdown content={f.content || "Nothing to preview yet."} /></div>
        ) : (
          <textarea className="content-input" aria-label="Content in Markdown" placeholder="Write in Markdown…" value={f.content} onChange={set("content")} required minLength={10} />
        )}

        <label>
          Summary
          <textarea value={f.excerpt} onChange={set("excerpt")} maxLength={500} rows={3} placeholder="One or two sentences shown on the homepage" />
        </label>
      </div>

      <aside className="stack">
        <section className="panel stack publish">
          <p className="muted">Status: {status === "published" && scheduled ? "scheduled" : status}</p>
          {error ? <p className="notice error" role="alert">{error}</p> : null}
          <button type="submit" value="published" className="primary" disabled={pending}>
            {pending ? "Saving…" : scheduled ? "Schedule" : status === "published" ? "Update post" : "Publish"}
          </button>
          <button type="submit" value="draft" disabled={pending}>{status === "published" ? "Unpublish to draft" : "Save draft"}</button>
          {post && status !== "archived" ? <button type="submit" value="archived" disabled={pending}>Archive</button> : null}
          <label>
            Publish date (your time)
            <input type="datetime-local" value={mounted ? toDatetimeLocal(f.when) : ""} onChange={(e) => setF((old) => ({ ...old, when: e.target.value ? new Date(e.target.value).toISOString() : "" }))} />
          </label>
          <p className="muted">Leave empty to publish now.</p>
          <Link href="/admin/posts">Back to posts</Link>
        </section>

        <section className="panel stack">
          <label>Tags<input value={f.tags} onChange={set("tags")} placeholder="travel, notes" /></label>
          <label>Categories<input value={f.categories} onChange={set("categories")} /></label>
          <label>Cover image URL<input type="url" value={f.coverUrl} onChange={set("coverUrl")} placeholder="https://" /></label>
          <label>Cover description<input value={f.coverAlt} onChange={set("coverAlt")} maxLength={200} /></label>
          <label className="check">
            <input type="checkbox" checked={f.featured} onChange={(e) => setF((old) => ({ ...old, featured: e.target.checked }))} />
            Feature on homepage
          </label>
        </section>

        <details className="panel">
          <summary>Link and search settings</summary>
          <div className="stack">
            <label>Slug<input value={f.slug} onChange={set("slug")} placeholder={slugify(f.title) || "made-from-title"} /></label>
            <p className="muted">/post/{slugify(f.slug || f.title)}</p>
            <label>Search title<input value={f.seoTitle} onChange={set("seoTitle")} maxLength={120} /></label>
            <label>Search description<textarea value={f.seoDescription} onChange={set("seoDescription")} maxLength={300} rows={3} /></label>
            <label>Extra metadata (JSON)<textarea className="code" value={f.extra} onChange={set("extra")} rows={8} /></label>
          </div>
        </details>
      </aside>
    </form>
  );
}
