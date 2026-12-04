# Authentication

**What this is.** Who a VitePress build reads Exponential's content as, and how to set that up. This package does no
signing in of its own: it uses the client you pass. **When to use it.** Before the first build against a real site,
and whenever pages are missing that the administration shows.

Quick example, anonymous by default and a key only when the environment has one:

```ts
// .vitepress/exponential.ts
import { apiKey, createClient } from '@exponentialcms/client';

const key = process.env['EXPONENTIAL_API_KEY'];
export const client = createClient({
  url: 'https://www.example.com',
  siteaccess: 'site',
  ...(key ? { auth: apiKey(key) } : {}),
});
```

## Choose who the build reads as

| Build reads as | Use when | Set up |
|---|---|---|
| **anonymous** (recommended) | the site is public: the build should show exactly what visitors may see | no `auth` |
| a **personal API key** with `graphql:read` | the build must read content the anonymous user may not (an intranet, members' pages published behind your host's own login) | `apiKey(process.env.EXPONENTIAL_API_KEY)`, the key in the build's secrets |

The policies of the user decide what a walk returns: content the user may not read is simply not in the list, so it
gets no page and no list entry. A build with an editor's key would publish drafts-in-waiting, hidden pages and
internal sections. If you need a key, give its owner a role that reads exactly what the site should publish.

## Keys stay at build time

Loaders and paths files run in Node during the build (and in the dev server), never in the browser, so a key in their
environment is not shipped. Two ways it can still leak, both yours to avoid:

- **Returning it.** Whatever a loader's `transform` returns, and every route param, is written into the built pages.
- **Logging it.** A middleware or error handler that prints request headers puts the key into build logs, which hosts
  often keep and show to every team member.

## Rate limits

An anonymous build counts against `RateLimitAnonymous` (120 requests per minute per IP address by default). A walk of
2 000 articles at `pageSize: 100` is 20 requests per loader or paths file, well within it. A build machine that many
projects share (CI runners behind one address) can reach it: use a key (600 per minute per key) or ask the site to
raise the limit for your build address. See [performance.md](performance.md).

## The request shield

If the site answers your build with `ExponentialShieldChallengeError`, its request shield wants a browser check that a
build cannot pass. Ask the site to exempt `/api/**` from the check, or to trust your key.

More about keys, scopes and policies: [exponential-background.md](exponential-background.md#signing-in-anonymous-keys-tokens).
