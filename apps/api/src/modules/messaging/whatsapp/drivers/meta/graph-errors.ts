import { WA_ERROR } from '@ab/catalog';
import { isWaAuthError } from '@ab/shared';
import { z } from 'zod';
import type { ErrorTable } from '@/common/infra/http/errors';
import type { HttpFailure } from '@/common/infra/http/failure';
import type { GraphEnv } from '@/config/env/env';
import { reachInfo, serverDown, TIMEOUT_INFO } from '@/modules/messaging/whatsapp/drivers/transport-info';
import { WaError } from '@/modules/messaging/whatsapp/whatsapp.types';

// The Graph API's error tables (docs/36 h8, h8b): Meta's error body → WaError, by failure kind.

export const metaErrorSchema = z.object({
  error: z.object({
    message: z.string().optional(),
    code: z.number().optional(),
    error_user_msg: z.string().optional(),
    error_data: z.object({ details: z.string().optional() }).optional(),
  }),
});

type Status = Extract<HttpFailure, { kind: 'status' }>;

/** Only a status failure reaches the table's default (every other kind has its own entry). */
const NO_STATUS = { status: 0, body: null, text: '' };
const statusOf = (f: HttpFailure): Pick<Status, 'status' | 'body' | 'text'> =>
  f.kind === 'status' ? f : NO_STATUS;

type MetaError = z.infer<typeof metaErrorSchema>['error'];

/** Meta's own error: its message (else the fallback), code and details. */
function fromMeta(e: MetaError, status: number): WaError {
  const details = e.error_data?.details ?? e.error_user_msg;
  const message = e.message ?? `WhatsApp HTTP ${status}`;
  const code = e.code ?? null;
  return new WaError(message, { code, status, details, ...serverDown(status, code) });
}

/** Meta's `{ error: { code, message, error_data.details } }`; anything else keeps code null. */
export function waErrorFrom(f: HttpFailure): WaError {
  const { status, body, text } = statusOf(f);
  const meta = metaErrorSchema.safeParse(body);
  if (meta.success) return fromMeta(meta.data.error, status);
  const details = text || undefined;
  return new WaError(`WhatsApp HTTP ${status}`, { code: null, status, details, ...serverDown(status, null) });
}

const KEY_REFUSED = new Set([401, 403]);
const PAYMENT_REQUIRED = 402;

/** Kapso's own 402 body when the project balance is empty (not Meta's error shape). */
const kapsoUnpaidSchema = z.object({
  error: z.string(),
  code: z.enum(['insufficient_credits', 'service_credits_exhausted']),
});

/** A keyed Kapso call keeps Meta's error body or Kapso's own empty-balance body. */
export const kapsoErrorSchema = z.union([metaErrorSchema, kapsoUnpaidSchema]);

interface DriverCase {
  env: GraphEnv;
  error: WaError;
  body: unknown;
}

/** Kapso's own refusal: 401 / 403, no Meta auth code, and no Meta code that differs from it. */
function kapsoRefused({ env, error: { info } }: DriverCase): boolean {
  const kapsoKey = env.provider === 'kapso' && KEY_REFUSED.has(info.status);
  const ownCode = info.code === null || info.code === info.status;
  return kapsoKey && ownCode && !isWaAuthError(info.code);
}

/** Kapso's 402 for an empty balance; its other 402 codes are not a payment hold. */
const kapsoUnpaid = ({ env, error, body }: DriverCase): boolean =>
  env.provider === 'kapso' &&
  error.info.status === PAYMENT_REQUIRED &&
  kapsoUnpaidSchema.safeParse(body).success;

/**
 * Kapso refusing its project key (HTTP 401 / 403 with no Meta code of its own) is a broken
 * credential: tagged `credential: 'kapso'` (never Meta's 190, whose words point at Business
 * Manager), so the sender holds the line's queue instead of failing every row and the admin is
 * told to fix KAPSO_API_KEY.
 */
function refusedKey({ error }: DriverCase): WaError {
  const info = { ...error.info, credential: 'kapso' as const };
  return new WaError(`Kapso refused the API key: ${error.message}`, info);
}

/**
 * An empty Kapso balance is the account, like Meta's 131042: mapped to it so the payment hold keeps
 * the row queued with the try uncounted and it sends once the balance is topped up, instead of
 * burning every retry on a code-null error that the admin's Retry would only repeat.
 */
function unpaidBalance({ error, body }: DriverCase): WaError {
  const said = kapsoUnpaidSchema.safeParse(body).data?.error ?? '';
  const message = `Kapso balance has no credits left: ${said}`;
  return new WaError(message, { ...error.info, code: WA_ERROR.paymentIssue });
}

/** First match wins; Meta's own errors and every other Kapso answer pass through unchanged. */
const DRIVER_RULES: readonly [(c: DriverCase) => boolean, (c: DriverCase) => WaError][] = [
  [kapsoUnpaid, unpaidBalance],
  [kapsoRefused, refusedKey],
];

/** body: the failure's parsed body, for the driver's own error shapes. */
export function byDriver(env: GraphEnv, error: WaError, body: unknown = null): WaError {
  const c = { env, error, body };
  const rule = DRIVER_RULES.find(([when]) => when(c));
  return rule ? rule[1](c) : error;
}

/** A keyed call's status failure, rewritten by the line's driver (byDriver). */
export const driverError = (env: GraphEnv, f: HttpFailure): WaError =>
  byDriver(env, waErrorFrom(f), statusOf(f).body);

/** The zod issues of a 2xx body that is not what the call expects, capped at 300 chars. */
const issuesOf = (f: HttpFailure): string => {
  const issues = f.kind === 'shape' ? f.issues : [];
  return new z.ZodError(issues).message.slice(0, 300);
};

/** A 2xx whose body is not what the call expects: Meta answered, but not as expected. */
const shapeError = (f: HttpFailure): WaError =>
  new WaError('Unexpected WhatsApp response', { code: null, status: 200, details: issuesOf(f) });

/** No credential involved: the table of every Graph call, and all of the download_url's. */
export const PLAIN: ErrorTable<WaError> = {
  network: (f) => new WaError('WhatsApp request failed', reachInfo(f.kind === 'network' && f.reached)),
  timeout: () => new WaError('WhatsApp request timed out', TIMEOUT_INFO),
  shape: shapeError,
  default: waErrorFrom,
};

/**
 * docs/36 h8b (1): a `POST {phone}/messages` that got a 2xx has reached Meta, so a body that does
 * not parse (no message id) is `uncertain`: the sender fails the row instead of sending it twice.
 */
export const SENT_SHAPE: Partial<ErrorTable<WaError>> = {
  shape: (f) => {
    const e = shapeError(f);
    return new WaError(e.message, { ...e.info, uncertain: true });
  },
};
