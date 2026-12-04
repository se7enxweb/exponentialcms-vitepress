// Ambient names the documentation's code blocks may use without setting them up first (scripts/check-doc-blocks.mjs
// type-checks every block with these files). Each stands for something your own project has.
import type { ExponentialClient } from '@exponentialcms/client';

declare global {
  /** The client of the build, as `createClient({ url, siteaccess })` in `.vitepress/exponential.ts` makes it. */
  const client: ExponentialClient;
  /** The Web Request a function of your host received (a webhook route). */
  const request: Request;
}

export {};
