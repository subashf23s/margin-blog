/** Turn a title into a URL-safe slug. Input is treated as a display title. */
export function slugify(input: string): string {
  const normalized = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");

  return normalized || "post";
}

/** Short random suffix used when a slug is already taken. */
export function slugSuffix(): string {
  return Math.random().toString(36).slice(2, 6);
}
