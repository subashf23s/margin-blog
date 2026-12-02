import type { ContentFormat } from "@/lib/types";

type BlockType = "p" | "h2" | "h3" | "quote" | "ul" | "ol";

interface Block {
  type: BlockType;
  lines: string[];
}

/**
 * A deliberately small markdown-lite parser: headings, quotes, lists, and
 * paragraphs. Inline formatting stays plain so rendering remains predictable.
 */
export function parseBlocks(content: string): Block[] {
  const normalized = content.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const blocks: Block[] = [];

  for (const chunk of normalized.split(/\n{2,}/)) {
    const lines = chunk.split("\n").map((line) => line.trim());
    const first = lines[0] ?? "";

    if (/^###\s+/.test(first) && lines.length === 1) {
      blocks.push({ type: "h3", lines: [first.replace(/^###\s+/, "")] });
      continue;
    }

    if (/^##\s+/.test(first) && lines.length === 1) {
      blocks.push({ type: "h2", lines: [first.replace(/^##\s+/, "")] });
      continue;
    }

    if (lines.every((line) => line.startsWith("> "))) {
      blocks.push({
        type: "quote",
        lines: [lines.map((line) => line.slice(2)).join(" ")],
      });
      continue;
    }

    if (lines.every((line) => /^[-*]\s+/.test(line))) {
      blocks.push({
        type: "ul",
        lines: lines.map((line) => line.replace(/^[-*]\s+/, "")),
      });
      continue;
    }

    if (lines.every((line) => /^\d+[.)]\s+/.test(line))) {
      blocks.push({
        type: "ol",
        lines: lines.map((line) => line.replace(/^\d+[.)]\s+/, "")),
      });
      continue;
    }

    blocks.push({ type: "p", lines: [lines.join(" ")] });
  }

  return blocks;
}

export default function PostBody({
  content,
  contentFormat = "text",
}: {
  content: string;
  contentFormat?: ContentFormat;
}) {
  if (contentFormat === "html") {
    // Stored HTML is sanitized by the API on write (tags, schemes, and image
    // hosts are allowlisted), so it is safe to render as trusted markup.
    return (
      <div
        className="article-body"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  }

  const blocks = parseBlocks(content);

  return (
    <div className="article-body">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "h2":
            return <h2 key={index}>{block.lines[0]}</h2>;
          case "h3":
            return <h3 key={index}>{block.lines[0]}</h3>;
          case "quote":
            return <blockquote key={index}>{block.lines[0]}</blockquote>;
          case "ul":
            return (
              <ul key={index}>
                {block.lines.map((line, lineIndex) => (
                  <li key={lineIndex}>{line}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={index}>
                {block.lines.map((line, lineIndex) => (
                  <li key={lineIndex}>{line}</li>
                ))}
              </ol>
            );
          default:
            return <p key={index}>{block.lines[0]}</p>;
        }
      })}
    </div>
  );
}
