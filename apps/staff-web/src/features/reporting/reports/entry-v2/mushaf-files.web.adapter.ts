import { readStaticJson, type MushafFilesPort } from '@ab/client-core';

/** The page files sit in this web host's public folder (immutable, hashed path). */
export const webMushafFiles: MushafFilesPort = { json: readStaticJson };
