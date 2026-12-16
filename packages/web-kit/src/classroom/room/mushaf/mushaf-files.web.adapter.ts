import { readStaticJson, type MushafFilesPort } from '@ab/client-core';

/** The page files sit in this web host's public folder (hashed paths, cached as immutable). */
export const webMushafFiles: MushafFilesPort = { json: readStaticJson };
