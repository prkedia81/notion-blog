/**
 * Escape a string destined for an HTML *text node*.
 *
 * Notion block content is authored by humans, so it routinely contains `<`, `&`
 * and quotes that would otherwise produce broken (or unsafe) markup once
 * interpolated into a template string.
 *
 * The `&` replacement MUST run first — otherwise the ampersands introduced by
 * the later replacements would themselves be escaped, yielding `&amp;lt;`.
 */
export function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escape a value destined for a double-quoted HTML attribute.
 *
 * Deliberately an alias rather than a second implementation: the rules are
 * identical, and two implementations could drift. The separate name documents
 * intent at the call site.
 */
export const escapeAttr = escapeHtml;

/**
 * Neutralise script-bearing URL schemes before a URL reaches an `href`/`src`.
 *
 * Returns the URL unchanged for anything legitimate (http, https, mailto,
 * protocol-relative, absolute/relative paths, fragments) and an empty string
 * for the handful of schemes that can execute. Callers should treat `''` as
 * "do not emit this link at all".
 */
export function safeUrl(url: string): string {
  const raw = String(url ?? '').trim();
  if (!raw) return '';

  // Strip control characters and whitespace before testing the scheme, because
  // browsers read `java\tscript:` and `java\nscript:` as `javascript:`.
  // eslint-disable-next-line no-control-regex
  const normalized = raw.replace(/[\u0000-\u0020]/g, '').toLowerCase();

  if (/^(javascript|vbscript|file):/.test(normalized)) return '';
  // `data:` is only safe here for images.
  if (/^data:/.test(normalized) && !/^data:image\//.test(normalized)) return '';

  return raw;
}
