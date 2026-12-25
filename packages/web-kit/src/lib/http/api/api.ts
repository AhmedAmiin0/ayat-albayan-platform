import {
  type ApiBlob,
  boundReads,
  callWith,
  createApiClient,
  readTimeoutFor,
  withReadDeadline,
} from '@ab/client-core';
import { CLIENT_ENGINES, ROOM_ENGINES_HEADER } from '@ab/schedule';
import { WEB_CLIENT_TAG } from '@ab/web-kit/lib/http/client-tag';
import { env } from '@ab/web-kit/lib/http/env';
import { supabase } from '@ab/web-kit/lib/http/supabase';

// The one client lives in @ab/client-core (docs/27 E1); this module injects web's env, session and tag.
export { ApiError, type SendMethod } from '@ab/client-core';

/** The web can run every call engine: a join may then answer with an Agora room (docs/82 §2). */
const ENGINES = { [ROOM_ENGINES_HEADER]: CLIENT_ENGINES.join(',') };

const client = createApiClient({
  baseUrl: () => env.apiUrl,
  accessToken: async () => (await supabase.auth.getSession()).data.session?.access_token ?? null,
  clientTag: () => WEB_CLIENT_TAG,
  headers: ENGINES,
});

// The signed-link pages (no login): the same client that never sends the session's token.
const publicClient = createApiClient({
  baseUrl: () => env.apiUrl,
  accessToken: () => Promise.resolve(null),
  clientTag: () => WEB_CLIENT_TAG,
  headers: ENGINES,
});

// The report page's code gate: the public client that also sends and keeps the report's cookie.
const cookieClient = createApiClient({
  baseUrl: () => env.apiUrl,
  accessToken: () => Promise.resolve(null),
  clientTag: () => WEB_CLIENT_TAG,
  credentials: 'include',
});

/**
 * One request to the API with the session's token (docs/62 part 3 §3b). A read with no answer
 * within readTimeoutFor(path) rejects as no answer and frees its request (docs/43 AU9).
 */
export const call = callWith(
  boundReads(client, (send, init, path) =>
    withReadDeadline(send, init, { timeoutMs: readTimeoutFor(path) }),
  ),
);

/** call() for a signed-link page: no Authorization header, whoever is signed in. */
export const publicCall = callWith(publicClient);

/** publicCall() that sends and keeps cookies (credentials: 'include'). */
export const cookieCall = callWith(cookieClient);

/** A file from the API with the session's token (CSV exports): its bytes and headers. */
export function apiBlob(path: string, init?: RequestInit): Promise<ApiBlob> {
  return client.apiBlob(path, init);
}
