/**
 * Convert arbitrary text into a URL-safe slug.
 *
 * Used both for blog post slugs (when a post has no explicit `slug` property)
 * and for heading anchor ids consumed by the table-of-contents renderer.
 *
 * Note that non-ASCII input (accented characters, CJK, emoji) collapses to
 * hyphens and can therefore produce an empty string — callers that need a
 * guaranteed-non-empty identifier must supply their own fallback.
 */
export function convertToSlug(text: string): string {
  return (
    String(text ?? '')
      // Convert to lowercase
      .toLowerCase()
      // Replace all special characters and spaces with hyphens
      .replace(/[^a-z0-9]+/g, '-')
      // Remove hyphens from start and end
      .replace(/^-+|-+$/g, '')
      // Remove consecutive hyphens
      .replace(/-+/g, '-')
  );
}
