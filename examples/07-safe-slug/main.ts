// safeSlug(): URL aliases to path segments that can never leave their directory.
import assert from 'node:assert/strict';
import { safeSlug } from '@exponentialcms/vitepress';
import { show } from '../_mock/site.js';

const cases: [string | null | undefined, string | null][] = [
  ['fitness/ten-minutes-of-mobility', 'fitness/ten-minutes-of-mobility'],
  ['Showcase/Article Test', 'showcase/article-test'],
  ['Café/Crème brûlée', 'cafe/creme-brulee'], // accents removed (NFKD)
  ['news%2F2026/summary', 'news-2026/summary'], // an escape is decoded first; "/" inside a segment becomes "-"
  ['../../etc/passwd', 'etc/passwd'], // ".." segments disappear
  ['%2e%2e/%2e%2e', null],
  ['a\\b', 'a/b'], // backslashes split like slashes
  ['', null], // the root node's alias
  [null, null],
  [undefined, null],
  ['Новости/статья', null], // nothing ASCII is left
];
for (const [input, expected] of cases) {
  show(JSON.stringify(input), '->', JSON.stringify(safeSlug(input)));
  assert.equal(safeSlug(input), expected, String(input));
}
// every segment is at most 100 characters
assert.equal(safeSlug('x'.repeat(250))?.length, 100);
