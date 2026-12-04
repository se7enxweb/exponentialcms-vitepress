// A stand-in for the reader's `.vitepress/exponential.ts` (the module of the quick start that creates the client), so
// documentation blocks that import it by a relative path type-check. scripts/check-doc-blocks.mjs copies this
// directory next to the blocks.
import { createClient } from '@exponentialcms/client';

export const client = createClient({ url: 'https://www.example.com', siteaccess: 'site' });
