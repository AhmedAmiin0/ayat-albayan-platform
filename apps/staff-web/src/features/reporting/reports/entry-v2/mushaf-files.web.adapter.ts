import { readStaticJson } from '@ab/client-core';
import { type MushafFilesPort } from '@ab/client-core/mushaf';

/** The page files sit in this web host's public folder (immutable, hashed path). */
export const webMushafFiles: MushafFilesPort = { json: readStaticJson };
