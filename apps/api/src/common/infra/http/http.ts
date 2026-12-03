import { jsonText } from '@ab/core';
import { z } from 'zod';
import { readCapped } from './bytes';
import { withDeadline, type Phase } from './deadline';
import { Failed, Passthrough, type FetchLike, type HttpFailure } from './failure';
import type { BytesCall, Http, HttpProfile, HttpRequest } from './http.types';
import { timed } from './http-timing';
import { initOf, urlOf, whereOf } from './request';

// The one outbound client of the api (docs/36 H-1): a profile per integration, no retries (a send
// path must never resend an `uncertain` request; retries stay with send-plan, backoff, pg-boss).

const TEXT_CAP = 300;

/** The runtime's fetch, for an integration whose transport seam wraps it (crm's recording). */
export const runtimeFetch: FetchLike = fetch;

const jsonValue = jsonText(z.unknown());

/** The one JSON decode of the api's outbound calls: not JSON → null (the schema decides). */
function parseJson(text: string): unknown {
  try {
    return jsonValue.parse(text);
  } catch {
    return null;
  }
}

async function discard(res: Response): Promise<void> {
  await res.body?.cancel().catch(() => undefined);
}

interface Kept {
  body: unknown;
  text: string;
}

async function errorBodyOf<E extends Error>(profile: HttpProfile<E>, res: Response): Promise<Kept> {
  const schema = profile.errorBody;
  if (schema === 'omit') return discard(res).then(() => ({ body: null, text: '' }));
  const text = await res.text().catch(() => '');
  const parsed = schema.safeParse(parseJson(text));
  return { body: parsed.success ? parsed.data : null, text: text.slice(0, TEXT_CAP) };
}

async function statusFailure<E extends Error>(
  profile: HttpProfile<E>,
  res: Response,
  where: string,
): Promise<HttpFailure> {
  const kept = await errorBodyOf(profile, res);
  const retryAfter = res.headers.get('retry-after');
  return { kind: 'status', status: res.status, ...kept, retryAfter, where };
}

type OnResponse<T> = (res: Response, where: string) => Promise<T>;

/** headers() and the URL run inside the deadline too: a hung token refresh still ends on time. */
async function call<E extends Error, T>(
  profile: HttpProfile<E>,
  req: HttpRequest,
  read: OnResponse<T>,
): Promise<T> {
  const where = whereOf(profile.name, req);
  const ms = req.timeoutMs ?? profile.timeoutMs;
  const run = { ms, caller: req.signal, errors: profile.errors, where };
  // docs/42 42-2: every call's time and status, logged (http-timing) whatever the outcome.
  return timed(where, (seen) =>
    withDeadline(run, async (signal: AbortSignal, phase: Phase) => {
      const headers = await profile.headers();
      const url = urlOf(profile.base(), req);
      const send = profile.fetch ?? fetch;
      phase.sent = true;
      const res = await send(url, initOf({ profile, req, headers }, signal));
      phase.headers = true;
      seen(res.status);
      return read(res, where);
    }),
  );
}

/** A non-2xx goes to the table (through Failed); a 2xx is the reader's. */
const okOnly =
  <E extends Error, T>(profile: HttpProfile<E>, read: OnResponse<T>): OnResponse<T> =>
  async (res, where) => {
    if (!res.ok) throw new Failed(await statusFailure(profile, res, where));
    return read(res, where);
  };

function parsedBy<S extends z.ZodType>(schema: S): OnResponse<z.output<S>> {
  return async (res, where) => {
    const parsed = schema.safeParse(parseJson(await res.text()));
    if (!parsed.success) {
      throw new Failed({ kind: 'shape', status: res.status, issues: parsed.error.issues, where });
    }
    return parsed.data;
  };
}

interface Capped {
  bytes: Uint8Array<ArrayBuffer>;
  mime: string | null;
}

function cappedBy(c: BytesCall): OnResponse<Capped> {
  return async (res) => {
    const declared = Number(res.headers.get('content-length') ?? 0);
    if (declared > c.maxBytes) {
      await discard(res);
      throw new Passthrough(c.tooLarge());
    }
    const bytes = await readCapped(res.body, c.maxBytes, c.tooLarge);
    return { bytes, mime: res.headers.get('content-type') };
  };
}

const statusOnly: OnResponse<number> = async (res) => {
  await discard(res);
  return res.status;
};

/** The client for one integration. Never retries. */
export function createHttp<E extends Error>(profile: HttpProfile<E>): Http {
  return {
    json: (c) => call(profile, c, okOnly(profile, parsedBy(c.schema))),
    bytes: (c) => call(profile, c, okOnly(profile, cappedBy(c))),
    status: (c) => call(profile, c, statusOnly),
  };
}
