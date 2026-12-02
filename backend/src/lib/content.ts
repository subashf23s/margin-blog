import type { ContentFormat } from "../types/index.ts";
import { htmlToPlainText } from "./sanitize.ts";

function stripLightMarkdown(content: string): string {
  return content
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^[-*]\s+/gm, "")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function toPlainText(content: string, format: ContentFormat): string {
  return format === "html" ? htmlToPlainText(content) : stripLightMarkdown(content);
}

export function excerptFromContent(
  content: string,
  format: ContentFormat = "text",
  maxLength = 200,
): string {
  const plain = toPlainText(content, format);
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength).replace(/\s+\S*$/, "")}…`;
}

export function hasRenderableContent(content: string, format: ContentFormat): boolean {
  if (format === "html") {
    return htmlToPlainText(content).length > 0 || /<img\b/i.test(content);
  }
  return content.trim().length > 0;
}
