# Troubleshooting

**What this is.** Symptoms, causes and fixes for everything that commonly goes wrong in a VitePress build with
`@exponentialcms/vitepress`. **When to use it.** A build failed or a page looks wrong.

Quick example, the first check when a build fails: can the build's user read the parent?

```ts
const answer = await client.request<{ node: { name: string } | null; currentUser: { signedInBy: string } }>(
  '{ node(id: 89) { name } currentUser { signedInBy } }',
);
console.log(answer.node?.name ?? 'node 89 is not readable', answer.currentUser.signedInBy);
```

## The build fails

| Message | Cause | Fix |
|---|---|---|
| `node 89 cannot be read` | wrong id, wrong siteaccess, or the user may not read it | check the id in the administration, the `siteaccess` option, the key |
| `more than N pages below node X` | the subtree is larger than `maxPages * pageSize` | raise `maxPages` or `pageSize`; narrow `classes`/`depth` |
| `repeated the cursor` / `came twice at the same place` | content changed during the build, or a proxy caches API answers | build again; check proxies |
| `would both be published at <slug>` | two pages with one slug | a `slug` function or one paths file per folder ([slugs.md](slugs.md)) |
| `is not one safe path segment` | your `slug` returned a path or upper case | return one segment of `a-z 0-9 . _ -` |
| `Cannot query field "x" on type "Content"` | a class field outside an inline fragment | `... on ng_article { x }` |
| `COMPLEXITY_LIMIT` | page size times selection too large | lower `pageSize` |
| `XmlParseError` | a rich text field with broken XML | fix it in the administration (the error names the position) |
| `ExponentialRateLimitError` | many builds from one address | a key, or a higher limit for the build address |
| `TypeError: ... is not a route parameter name` | `param` is not an identifier | `[slug].paths.ts` needs `slug` |

## Pages look wrong

| Symptom | Cause | Fix |
|---|---|---|
| the page shows `\{` or `\:` | the Markdown was inserted somewhere that is not Markdown (`v-html`, a component prop) | put it at `<!-- @content -->` of the page template |
| the page shows `::: v-pre` literally | same | same |
| headings start at `#` under your own title | the rich text's levels | `headingOffset: 1` |
| links in articles go to `/content/view/...` or nowhere | links are stored as node ids | `resolveLink` ([dynamic-routes.md](dynamic-routes.md#links-inside-rich-text)) |
| images embedded in rich text are missing | embeds are left out of Markdown | select the image fields and show them in the template |
| a list entry links to a missing page | the loader and the paths file use different slug rules | one shared slug function ([slugs.md](slugs.md#keeping-links-and-pages-in-step)) |
| a page is missing | the build's user may not read it, it is hidden, or its class is not in `classes` | check as that user |
| an article appears under its main-language name | no translation in `language` | check `language` in the selection ([i18n.md](i18n.md)) |
| a page has an id as its address | the alias has no ASCII characters | a `slug` function |

## The dev server shows old content

`watch` is empty: the loader runs again only when the dev server restarts or the data file changes. Restart it.

## Getting help

Collect the package versions, the full error message, the request id of a failing request (the client's errors have
`requestId`), and the walk options (without keys).
