# FAQ

**What this is.** Short answers to the questions people ask most about `@exponentialcms/vitepress`. **When to use
it.** Before opening an issue.

Quick example: *can I use it without TypeScript?* Yes, in `.data.js` and `.paths.js` files:

```js
// articles.data.js
import { defineExponentialLoader } from '@exponentialcms/vitepress';
import { client } from './.vitepress/exponential';

export default defineExponentialLoader({ client, parentId: 89, selection: 'name' });
```

**Does it need VitePress installed to work?** No. It never imports VitePress; VitePress imports your files. Tests run
without it.

**Which VitePress versions?** 1.x (the loader and paths file shapes it documents).

**Why does the build fail instead of skipping a page?** A partial walk would publish a site with pages missing and no
error. The previous deploy stays online until a complete build succeeds.

**Why is my content inside `::: v-pre`?** So Vue never compiles text that came from the CMS. It renders like any other
Markdown.

**Can I use my own Markdown renderer?** Yes: walk with `@exponentialcms/query`, render with your renderer, then pass
the result through `vitepressSafeMarkdown()`.

**Can pages show images from the CMS?** Yes: select the image field (`image { alt variations(aliases: [...]) { url width height } }`)
and show it from `$params` in the template. Images embedded inside rich text are left out of Markdown.

**Does it work with `cleanUrls`?** Yes; it only produces slugs. Build your links the same way VitePress writes paths.

**How do I rebuild when an editor publishes?** A webhook to a function that calls your host's build hook:
[rebuilds.md](rebuilds.md).

**Can it show drafts?** Not in a public build. See
[rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md#previews-of-drafts).

**Does it use persisted queries?** No: it sends the walk's query text. Builds are not latency-critical.

**Can I cancel a walk?** Yes: pass `signal` (an `AbortSignal`, for example `AbortSignal.timeout(120_000)`). The walk
stops, the request in flight too, and nothing partial is returned.

**Is it free?** Yes: under the GNU GPL v2.0 or later, the GNU LGPL v2.1 or later, or the MIT License, at your choice (`MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`); see [LICENSING.md](../LICENSING.md).
