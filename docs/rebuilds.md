# Rebuilds on publish (deep dive)

**What this is.** How a VitePress site built from Exponential stays current: webhooks from the CMS, a small function
that verifies them, your host's build hook, and how often to rebuild. **When to use it.** After your first deploy.

Quick example, a function that turns a verified webhook into a build:

```ts
import { createWebhookReceiver, webhookResponse } from '@exponentialcms/client';

const receive = createWebhookReceiver({
  secret: process.env['EXPONENTIAL_WEBHOOK_SECRET'] ?? 'set-me',
  invalidate: async () => {
    const response = await fetch(process.env['BUILD_HOOK_URL'] ?? 'https://build.invalid', { method: 'POST' });
    if (!response.ok) throw new Error(`build hook answered ${response.status}`); // the CMS retries the delivery
  },
});

export async function POST(incoming: Request): Promise<Response> {
  return webhookResponse(await receive(incoming));
}
```

## Why a rebuild, not a revalidation

A VitePress site is files. There is nothing to purge: a change of content becomes visible only when the site is built
again. This package has no runtime part; the rebuild is your host's job.

## Set-up

1. **A build hook on your host.** Netlify, Vercel, Cloudflare Pages and CI systems give an address that starts a
   build when called. Keep it secret: anybody who knows it can start builds.
2. **A function that receives the webhook** (a serverless function, a route of another app). It verifies the
   signature and the timestamp with `createWebhookReceiver()` of `@exponentialcms/client`, then calls the build hook.
   Never point the CMS's webhook straight at the build hook: it would not be verified.
3. **The webhook on the CMS**, naming the event kinds that should rebuild:

```bash
./console exp:graphql:webhooks --add=docs --url=https://hooks.example.com/rebuild \
    --events=publish,update,move,hide,reveal,trash,delete --classes=ng_article --apply
```

The command shows the signing secret once: put it into the function's environment as `EXPONENTIAL_WEBHOOK_SECRET`.

## How often

Each publish triggers a build. An editor who publishes ten articles in a minute starts ten builds. Most hosts queue
or cancel superseded builds; if yours does not, debounce in the function (start a build at most every few minutes),
or rebuild on a schedule and use webhooks only for urgent kinds (`trash`, `delete`, `hide`).

## Only some content

Filter by class on the CMS (`--classes=`), by subtree (`SubtreeList[]`), or in the function:

```ts
import { createWebhookReceiver } from '@exponentialcms/client';

const receive = createWebhookReceiver({
  secret: process.env['EXPONENTIAL_WEBHOOK_SECRET'] ?? 'set-me',
  invalidate: async (_tags, event) => {
    if (event.classIdentifier !== 'ng_article' && event.event !== 'clear') return;
    await fetch(process.env['BUILD_HOOK_URL'] ?? 'https://build.invalid', { method: 'POST' });
  },
});
```

## If a build fails

A walk that cannot complete fails the build, and the host keeps serving the previous version. Check the build log for
the message ([troubleshooting.md](troubleshooting.md)); the next publish starts a new build.
