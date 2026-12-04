# Security

**What this is.** The threats a VitePress site built from CMS content faces, what this package does about each, and
what remains your job. **When to use it.** Before going live, and when reviewing a change to a loader or paths file.

Quick example, the protections in one call:

```ts
import { richTextMarkdown } from '@exponentialcms/vitepress';

richTextMarkdown('<section><paragraph>{{ 1+1 }} &lt;script&gt; &lt;!-- @include: ../.env --&gt;</paragraph></section>');
// braces escaped, < escaped, <!-- broken, all inside ::: v-pre: nothing runs, nothing is included
```

## The threats and the protections

| Threat | Where | Protection |
|---|---|---|
| Vue template injection (`{{ expr }}` in content runs in the build and in browsers) | route content | braces escaped outside code, everything inside a `::: v-pre` container |
| HTML or `<script>` in content | route content | `@exponentialcms/richtext` escapes `<`, `>` and Markdown characters in text |
| closing the container early with a line of colons | route content | leading colons escaped; the fence longer than any run left |
| `<!-- @include: path -->` pasting a file of the build machine | route content, code included | every `<!--` broken with a zero-width space |
| `<<< path` importing a file as code | route content, code included | every line-leading `<<<` broken |
| `__VP_PARAMS_` ending the params block of a page | params and content | params holding it refused; in content broken |
| path traversal through slugs (`../../`) | file names of built pages | slugs are one safe segment; `safeSlug` drops `..` |
| one page overwriting another | slugs | a collision stops the build |
| a partial site published silently | walks | an incomplete walk throws |
| query injection through the selection | your code | values are GraphQL variables; the selection is checked (no comments, balanced braces, not an operation) |

## What remains your job

- **The selection is code.** It is checked for structure, not for meaning. Never build it from input.
- **Your page template.** Only `content` is made safe. What you write in `[slug].md` and in Vue components is compiled
  as usual; showing params with `{{ $params.title }}` is safe (Vue escapes values), `v-html` with content is not.
- **What loaders return.** Everything is shipped to every visitor: no keys, no internal fields, no personal data.
- **Keys.** Prefer an anonymous build. A key lives in the build's secret store, never in a loader's result, a param,
  or a log line. See [authentication.md](authentication.md).
- **Links.** `resolveLink` decides addresses; return only paths and `https:` addresses you mean. The renderer writes
  only `http:`, `https:`, `mailto:`, `tel:` and paths.
- **Webhooks for rebuilds.** Verify them (`createWebhookReceiver`), keep the build hook secret. See
  [rebuilds.md](rebuilds.md).
- **Markdown you pass in yourself.** `vitepressSafeMarkdown()` does not sanitize HTML in Markdown you wrote; see
  [safe-markdown.md](safe-markdown.md#what-it-does-not-do).

## Reporting a vulnerability

Report security problems privately to the maintainers (see the repository's security policy on GitHub, or
info@se7enx.com), not in a public issue.
