import sanitizeHtml from "sanitize-html";
import { imageCdnOrigin } from "./images.ts";

const ALLOWED_TAGS = [
  "p",
  "h2",
  "h3",
  "h4",
  "strong",
  "b",
  "em",
  "i",
  "s",
  "u",
  "blockquote",
  "ul",
  "ol",
  "li",
  "code",
  "pre",
  "hr",
  "br",
  "a",
  "img",
];

function isCdnImage(src: string, origin: string): boolean {
  try {
    const url = new URL(src);
    return url.protocol === "https:" && url.origin === origin;
  } catch {
    return false;
  }
}

/**
 * Sanitize editor HTML before it is stored. Images may only point at our
 * CloudFront distribution; scripts, event handlers, and inline styles are
 * discarded. This runs on write, so reads can trust stored HTML.
 */
export function sanitizePostHtml(html: string): string {
  const origin = imageCdnOrigin();

  return sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "title", "width", "height", "loading", "decoding"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["https"] },
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, rel: "noopener noreferrer nofollow" },
      }),
      img: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          loading: "lazy",
          decoding: "async",
        },
      }),
    },
    exclusiveFilter: (frame) =>
      frame.tag === "img" && (!frame.attribs.src || !isCdnImage(frame.attribs.src, origin)),
    disallowedTagsMode: "discard",
  });
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
};

function decodeEntities(text: string): string {
  const fromCode = (code: number, fallback: string): string =>
    Number.isInteger(code) && code >= 0 && code <= 0x10ffff
      ? String.fromCodePoint(code)
      : fallback;

  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      return fromCode(Number.parseInt(entity.slice(2), 16), match);
    }
    if (entity.startsWith("#")) {
      return fromCode(Number.parseInt(entity.slice(1), 10), match);
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

export function htmlToPlainText(html: string): string {
  const spaced = html.replace(
    /<\/(?:p|h[1-6]|li|blockquote|pre|div|figcaption)>|<br\s*\/?>/gi,
    " ",
  );

  const text = sanitizeHtml(spaced, { allowedTags: [], allowedAttributes: {} });
  return decodeEntities(text).replace(/\s+/g, " ").trim();
}

export function hasRenderableHtml(html: string): boolean {
  return htmlToPlainText(html).length > 0 || /<img\b/i.test(html);
}
