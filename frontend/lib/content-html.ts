import type { ContentFormat } from "./types";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Convert a legacy markdown-lite essay into editor HTML. Runs once when a post
 * written before rich text is opened for editing; the saved result is HTML.
 */
export function plainTextToHtml(content: string): string {
  const normalized = content.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "";

  return normalized
    .split(/\n{2,}/)
    .map((chunk) => {
      const lines = chunk.split("\n").map((line) => line.trim());
      const first = lines[0] ?? "";

      if (/^###\s+/.test(first) && lines.length === 1) {
        return `<h3>${escapeHtml(first.replace(/^###\s+/, ""))}</h3>`;
      }
      if (/^##\s+/.test(first) && lines.length === 1) {
        return `<h2>${escapeHtml(first.replace(/^##\s+/, ""))}</h2>`;
      }
      if (lines.every((line) => line.startsWith("> "))) {
        return `<blockquote><p>${escapeHtml(
          lines.map((line) => line.slice(2)).join(" "),
        )}</p></blockquote>`;
      }
      if (lines.every((line) => /^[-*]\s+/.test(line))) {
        const items = lines
          .map((line) => `<li>${escapeHtml(line.replace(/^[-*]\s+/, ""))}</li>`)
          .join("");
        return `<ul>${items}</ul>`;
      }
      if (lines.every((line) => /^\d+[.)]\s+/.test(line))) {
        const items = lines
          .map((line) => `<li>${escapeHtml(line.replace(/^\d+[.)]\s+/, ""))}</li>`)
          .join("");
        return `<ol>${items}</ol>`;
      }

      return `<p>${lines.map(escapeHtml).join("<br>")}</p>`;
    })
    .join("");
}

export function contentToPlainText(content: string, format: ContentFormat): string {
  if (format === "text") return content;
  return content
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#3?9;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function htmlHasContent(html: string): boolean {
  return contentToPlainText(html, "html").length > 0 || /<img\b/i.test(html);
}
