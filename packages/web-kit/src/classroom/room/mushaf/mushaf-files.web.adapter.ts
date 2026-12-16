import { createApiClient, type MushafFilesPort } from '@ab/client-core';
import { WEB_CLIENT_TAG } from '@ab/web-kit/lib/http/client-tag';

// The page files are static files of this web host (hashed paths, cached as immutable), so the
// one HTTP client reads them from the page's own origin, without a session token.
const host = createApiClient({
  baseUrl: () => '',
  accessToken: () => Promise.resolve(null),
  clientTag: () => WEB_CLIENT_TAG,
});

export const webMushafFiles: MushafFilesPort = {
  json: (path, signal) => host.request({ path, signal }),
};
