# Documentation of @exponentialcms/vitepress

**What this is.** The map of every page about `@exponentialcms/vitepress`: VitePress data loaders and dynamic routes
for Exponential content, with rich text as Markdown that VitePress cannot compile as a Vue template. **When to use
it.** Start here.

Quick example:

```ts
// articles.data.ts
import { defineExponentialLoader } from '@exponentialcms/vitepress';

export default defineExponentialLoader({ client, parentId: 89, selection: 'name' });
```

## Start here

| You are | Read, in this order |
|---|---|
| **new to Exponential or to this package** | [getting-started.md](getting-started.md), [exponential-background.md](exponential-background.md), [examples 01 to 03](../examples/README.md), [glossary.md](glossary.md) |
| **a framework developer** building the site | [data-loaders.md](data-loaders.md), [dynamic-routes.md](dynamic-routes.md), [slugs.md](slugs.md), [safe-markdown.md](safe-markdown.md), [vue-components.md](vue-components.md), [i18n.md](i18n.md), [testing.md](testing.md) |
| **operations** (builds, deploys, the CMS side) | [rebuilds.md](rebuilds.md), [authentication.md](authentication.md), [performance.md](performance.md), [errors-and-retries.md](errors-and-retries.md), [troubleshooting.md](troubleshooting.md), [security.md](security.md) |
| **a maintainer** of this package | [maintainers.md](maintainers.md), [api-reference.md](api-reference.md), [upgrading.md](upgrading.md) |

## All pages

| Page | What it covers |
|---|---|
| [getting-started.md](getting-started.md) | the first hour, step by step |
| [installation.md](installation.md) | package managers, peers, runtimes, module formats |
| [configuration.md](configuration.md) | every option, with type, default and example |
| [data-loaders.md](data-loaders.md) | `defineExponentialLoader()` in depth |
| [dynamic-routes.md](dynamic-routes.md) | `exponentialPaths()` in depth: params, content, links, checks |
| [slugs.md](slugs.md) | `safeSlug()`, slug functions, collisions |
| [safe-markdown.md](safe-markdown.md) | why and how content is made safe for VitePress |
| [vue-components.md](vue-components.md) | `ExpRichText` and `ExpImage` for themes and Vue pages |
| [rebuilds.md](rebuilds.md) | webhooks and build hooks |
| [authentication.md](authentication.md) | who the build reads as |
| [errors-and-retries.md](errors-and-retries.md) | every error that stops a build |
| [caching.md](caching.md) | the built site as the cache |
| [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) | build time, the dev server, what is not possible |
| [i18n.md](i18n.md) | languages and locales |
| [testing.md](testing.md) | the mock tree, failures, contract tests |
| [security.md](security.md) | threats and protections |
| [performance.md](performance.md) | build cost and limits |
| [troubleshooting.md](troubleshooting.md), [faq.md](faq.md) | help |
| [api-reference.md](api-reference.md) | every export, generated from the source |
| [exponential-background.md](exponential-background.md) | the server: end point, keys, content model, datatypes, events |
| [glossary.md](glossary.md) | the terms these pages use |
| [upgrading.md](upgrading.md) | versions and deprecation policy |
| [maintainers.md](maintainers.md) | architecture, build, CI, releasing |
| [guide.md](guide.md) | the original one-page guide |
