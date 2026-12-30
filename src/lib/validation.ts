import { z, ZodError } from "zod";
import { slugify } from "./text";

const urlSchema = z.string().url().max(2048);

function splitToArray(value: unknown): unknown {
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return value;
}

function removeEmptyKeys(obj: Record<string, any> | undefined, keys: string[]): void {
  if (!obj || typeof obj !== "object") {
    return;
  }

  for (const key of keys) {
    if (obj[key] === "") {
      delete obj[key];
    }
  }
}

export function cleanMetadataInput(raw: unknown): Record<string, any> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }

  const metadata: Record<string, any> = { ...raw };

  if (metadata.tags !== undefined) {
    metadata.tags = splitToArray(metadata.tags);
  }

  if (metadata.categories !== undefined) {
    metadata.categories = splitToArray(metadata.categories);
  }

  if (typeof metadata.featured === "string") {
    metadata.featured = metadata.featured === "true";
  }

  removeEmptyKeys(metadata, ["canonicalUrl", "series", "language"]);

  if (metadata.custom && typeof metadata.custom !== "object") {
    delete metadata.custom;
  }

  if (metadata.cover && typeof metadata.cover === "object") {
    removeEmptyKeys(metadata.cover, ["url", "alt"]);

    if (!metadata.cover.url) {
      delete metadata.cover;
    }
  }

  if (metadata.seo && typeof metadata.seo === "object") {
    if (metadata.seo.keywords !== undefined) {
      metadata.seo.keywords = splitToArray(metadata.seo.keywords);
    }

    removeEmptyKeys(metadata.seo, ["title", "description", "ogImage", "robots"]);

    if (Array.isArray(metadata.seo.keywords) && metadata.seo.keywords.length === 0) {
      delete metadata.seo.keywords;
    }

    if (Object.keys(metadata.seo).length === 0) {
      delete metadata.seo;
    }
  }

  if (metadata.author && typeof metadata.author === "object") {
    removeEmptyKeys(metadata.author, ["name", "email", "avatar", "bio", "twitter"]);

    if (!metadata.author.name) {
      delete metadata.author;
    }
  }

  if (metadata.social && typeof metadata.social === "object") {
    removeEmptyKeys(metadata.social, ["twitter", "mastodon"]);

    if (Object.keys(metadata.social).length === 0) {
      delete metadata.social;
    }
  }

  return metadata;
}

const authorSchema = z
  .object({
    name: z.string().min(1).max(120),
    email: z.string().email().max(200).optional(),
    avatar: urlSchema.optional(),
    bio: z.string().max(500).optional(),
    twitter: z.string().max(100).optional()
  })
  .catchall(z.any());

const coverSchema = z
  .object({
    url: urlSchema,
    alt: z.string().max(200).optional(),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional()
  })
  .catchall(z.any());

const seoSchema = z
  .object({
    title: z.string().max(120).optional(),
    description: z.string().max(300).optional(),
    keywords: z.array(z.string().max(80)).max(30).optional(),
    ogImage: urlSchema.optional(),
    twitterCard: z.enum(["summary", "summary_large_image"]).optional(),
    robots: z.string().max(100).optional()
  })
  .catchall(z.any());

const socialSchema = z
  .object({
    twitter: z.string().max(100).optional(),
    mastodon: urlSchema.optional()
  })
  .catchall(z.any());

export const metadataSchema = z
  .object({
    author: authorSchema.optional(),
    tags: z.array(z.string().min(1).max(80)).max(50).optional(),
    categories: z.array(z.string().min(1).max(80)).max(20).optional(),
    series: z.string().max(120).nullable().optional(),
    featured: z.boolean().optional(),
    language: z.string().min(2).max(10).optional(),
    canonicalUrl: urlSchema.optional(),
    cover: coverSchema.optional(),
    seo: seoSchema.optional(),
    social: socialSchema.optional(),
    custom: z.record(z.string(), z.any()).optional()
  })
  .catchall(z.any());

export const postInputSchema = z.object({
  title: z.string().min(3).max(200),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  excerpt: z.string().max(500).default(""),
  content: z.string().min(10),
  status: z.enum(["draft", "published", "archived"]),
  publishedAt: z.date().nullable().optional(),
  metadata: metadataSchema.default({})
});

export type PostInput = z.infer<typeof postInputSchema>;

export function parsePostFormData(formData: FormData): PostInput {
  const title = String(formData.get("title") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  const slug = slugify(rawSlug || title);

  const excerpt = String(formData.get("excerpt") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const status = String(formData.get("status") ?? "draft");

  const publishedAtRaw = String(formData.get("publishedAt") ?? "").trim();

  let publishedAt: Date | null = null;

  if (publishedAtRaw) {
    const parsedDate = new Date(publishedAtRaw);

    if (!Number.isNaN(parsedDate.getTime())) {
      publishedAt = parsedDate;
    }
  }

  if (status === "published" && !publishedAt) {
    publishedAt = new Date();
  }

  let metadataRaw = String(formData.get("metadataJson") ?? "{}").trim();

  if (!metadataRaw) {
    metadataRaw = "{}";
  }

  let parsedMetadataJson: unknown;

  try {
    parsedMetadataJson = JSON.parse(metadataRaw);
  } catch {
    throw new Error("Metadata JSON is invalid.");
  }

  const metadata = cleanMetadataInput(parsedMetadataJson);

  try {
    return postInputSchema.parse({
      title, slug, excerpt, content, status, publishedAt, metadata
    });
  } catch (error) {
    if (error instanceof ZodError) {
      const issue = error.issues[0];
      throw new Error(issue ? `${issue.path.join(" > ")}: ${issue.message}` : "Invalid post data.");
    }

    throw error;
  }
}

export const defaultMetadata = {
  author: { name: "Admin" },
  tags: [],
  categories: [],
  series: null,
  featured: false,
  language: "en",
  canonicalUrl: "",
  cover: { url: "", alt: "" },
  seo: { title: "", description: "", keywords: [] },
  social: {},
  custom: {}
};
