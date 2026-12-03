import { z } from 'zod';

const MISSING = 'missing';

/** A required build value: unset and blank both count as missing. */
export const envText = z.string({ error: MISSING }).min(1, MISSING);

/** A required http(s) base URL, such as the API or Supabase origin. */
export const envHttpUrl = envText.pipe(
  z.url({ protocol: /^https?$/, error: 'not an http(s) URL' }),
);
