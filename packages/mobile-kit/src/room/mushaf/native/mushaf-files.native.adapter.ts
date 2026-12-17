import { readStaticJson } from '@ab/client-core';
import type { MushafFilesPort } from '@ab/client-core/mushaf';
import { env } from '../../../lib/http/env';

/**
 * The page files on the family web host, under the text set's hash in their paths; the pages
 * query keeps them in memory, so nothing of the text ships inside the app.
 */
export const mushafFilesFrom = (origin: string): MushafFilesPort => ({
  json: (path, signal) => readStaticJson(`${origin}${path}`, signal),
});

export const nativeMushafFiles: MushafFilesPort = mushafFilesFrom(env.familyWebUrl);
