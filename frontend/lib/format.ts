import type { ContentFormat } from "./types";

export function formatDate(value: string | null): string {
  if (!value) return "Unpublished";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

export function readingTime(content: string, format: ContentFormat = "text"): string {
  const plain =
    format === "html"
      ? content
          .replace(/<[^>]*>/g, " ")
          .replace(/&[a-z]+;/gi, " ")
          .trim()
      : content;
  const words = plain.split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / 220))} min read`;
}
