/**
 * Safe path segments from URL aliases: every segment is lower case ASCII letters, digits, "-", "_" and ".", never
 * "." or "..", never empty, so a slug can go into a permalink or a file name without leaving its directory.
 */

const MAX_SEGMENT = 100;

function safeSegment(segment: string): string {
  let text = segment;
  try {
    text = decodeURIComponent(segment);
  } catch {
    // a broken escape: use the text as it is
  }
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, MAX_SEGMENT)
    .replace(/[-.]+$/g, '');
}

/**
 * The safe path of a URL alias: every segment decoded, accents removed, lower case, only `a-z 0-9 . _ -`, never `.`
 * or `..`, never empty, at most 100 characters; `/` and `\\` separate segments. `null` when nothing safe is left (the
 * root's empty alias, `..`, a non-Latin alias).
 *
 * @param urlAlias - The URL alias of a location.
 *
 * @example
 * ```ts
 * import { safeSlug } from '@exponentialcms/vitepress';
 *
 * safeSlug('Showcase/Article Test'); // 'showcase/article-test'
 * safeSlug('../../etc/passwd');      // 'etc/passwd'
 * safeSlug('');                      // null
 * ```
 */
export function safeSlug(urlAlias: string | null | undefined): string | null {
  if (typeof urlAlias !== 'string') return null;
  const segments = urlAlias
    .split(/[/\\]+/)
    .map(safeSegment)
    .filter((segment) => segment !== '');
  return segments.length > 0 ? segments.join('/') : null;
}
