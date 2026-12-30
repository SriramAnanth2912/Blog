import { createHash } from "node:crypto";

export { slugify } from "./text";

export function formatDate(input?: string | Date | null): string {
  if (!input) return "Unpublished";

  const date = new Date(input);

  if (Number.isNaN(date.getTime())) {
    return "Unpublished";
  }

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

export function readingTime(markdown: string): number {
  const words = markdown.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

export function hashIp(ip: string): string {
  const secret = process.env.AUTH_SECRET || "insecure-development-secret";

  return createHash("sha256").update(`${ip}:${secret}`).digest("hex");
}

