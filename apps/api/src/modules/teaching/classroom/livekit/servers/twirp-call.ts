import type { z } from 'zod';
import type { FetchLike } from '@/common/infra/http/failure';
import { createHttp } from '@/common/infra/http/http';
import type { Http } from '@/common/infra/http/http.types';
import type { LivekitEnv } from '@/config/env/env';
import { mintServerToken } from '@/modules/teaching/classroom/livekit/livekit-token';
import { TWIRP_ERRORS, twirpErrorSchema } from '@/modules/teaching/classroom/livekit/livekit-twirp';
import type { TwirpCall } from './room-servers.types';

/** Injection token of the LiveKit transport: a test double, or null for the global fetch. */
export const LIVEKIT_HTTP = Symbol('LIVEKIT_HTTP');

/** A Twirp call never had a deadline; a hung LiveKit now ends as LivekitError 504 (docs/36 h5). */
const TIMEOUT_MS = 15_000;

export const deleteRoomCall = (room: string): TwirpCall => ({
  method: 'livekit.RoomService/DeleteRoom',
  body: { room },
  grant: { roomCreate: true },
});

/** The signalling URL (wss://) as the HTTP base of the Twirp API (https://). */
export const twirpBase = (url: string): string =>
  url.replace(/^wss:/i, 'https:').replace(/^ws:/i, 'http:').replace(/\/+$/, '');

/** The LiveKit profile of the one outbound client; the base follows the config read per call. */
const twirpHttp = (url: string, transport: FetchLike | null, timeoutMs: number): Http =>
  createHttp({
    name: 'livekit',
    base: () => twirpBase(url),
    headers: () => Promise.resolve({}),
    timeoutMs,
    // A signed server token never follows a redirect to another host (T1).
    redirect: 'error',
    errorBody: twirpErrorSchema,
    errors: TWIRP_ERRORS,
    ...(transport ? { fetch: transport } : {}),
  });

interface ServerCall<S extends z.ZodType> {
  config: LivekitEnv;
  transport: FetchLike | null;
  call: TwirpCall;
  schema: S;
  timeoutMs?: number;
}

/** One Twirp method on the given server, under a short-lived token signed for that server. */
export async function twirpCall<S extends z.ZodType>(
  { config, transport, call, schema, timeoutMs = TIMEOUT_MS }: ServerCall<S>,
  now: Date,
): Promise<z.output<S>> {
  const headers = { authorization: `Bearer ${mintServerToken(config, call.grant, now)}` };
  const path = `twirp/${call.method}`;
  const http = twirpHttp(config.url, transport, timeoutMs);
  return http.json({ path, method: 'POST', json: call.body, headers, schema });
}
