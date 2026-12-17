import { readStaticJson } from '@ab/client-core';
import { type MushafFilesPort } from '@ab/client-core/mushaf';

/** The page files sit in this web host's public folder (hashed paths, cached as immutable). */
export const webMushafFiles: MushafFilesPort = { json: readStaticJson };
