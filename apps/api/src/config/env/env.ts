import { isIntegrationKey } from '@ab/catalog';
import { z } from 'zod';
import { numbersOverlay } from '@/common/configuration/integrations/numbers-overlay';
import { blankIsUnset, optionalSecret } from './env.blank';
import { recipientList } from './whatsapp/env.recipient-list';
import { envCandidates } from './env.sources';
import { GOOGLE_SHAPE } from './env.google';
import { CRM_SHAPE } from './whatsapp/env.crm';
import { KAPSO_SHAPE } from './whatsapp/env.kapso';
import { EVOLUTION_SHAPE } from './whatsapp/env.evolution';
import type { LineMode } from './whatsapp/env.whatsapp';
import { WEB_PUSH_SHAPE } from './env.web-push';
import { CALLS_SHAPE } from './env.calls';
import { LOGIN_CODE_SHAPE } from './env.login-code';
import { THREAD_REF_SHAPE } from './env.thread-ref';
import { LIVEKIT_SHAPE, overlayPinned } from './env.livekit';
import { RECORDING_SHAPE } from './env.recording';
import { STRIPE_SHAPE } from './env.stripe';
import { STORAGE_SHAPE } from './env.storage';
import { SENDER_SHAPE } from './whatsapp/env.sender';
import { EVENTS_SHAPE } from '@/common/infra/domain-events/events-transport.schemas';
import { WORK_SHAPE } from '@/common/jobs/work/work.schemas';
import { webOrigin } from '@/common/http/public-origin';
import { DB_TIMEOUT_DEFAULT_MS } from '@/common/db/db-timeout';

export { whatsappEnv, sendingAllowed, lineEnvs, appSecrets, lineNumbers, lineProvider, isGraphEnv } from './whatsapp/env.whatsapp';
export { lineGaps, duplicatePhone, bootGaps, DUPLICATE_CHAT_PHONE } from './env.gaps';
export { allowedRecipients, recipientAllowed, parseAllowedRecipients, kapsoWebhookSecret } from './whatsapp/env.whatsapp';
export type { WhatsappEnv, GraphEnv, MetaLineEnv, KapsoLineEnv, CrmLineEnv, EvolutionLineEnv, LineEnvs, LineNumbers } from './whatsapp/env.whatsapp';
export { livekitEnv, type LivekitEnv } from './env.livekit';
export { webPushEnv } from './env.web-push';
export { iceServers } from './env.calls';
export { googleEnv, googleRedirectUri, type GoogleEnv, type GoogleEndpoints } from './env.google';

// Secrets via env or Vault (rule 9). Fails fast at boot when something required is missing.
// WhatsApp and Expo values are all optional: without them messaging stays off (docs/12 §3).
// The integration keys (@ab/shared INTEGRATION_KEYS) may also come from the database (loadEnv).
const schema = z.object({
  PORT: z.coerce.number().default(3000),
  WEB_ORIGIN: webOrigin,
  SUPABASE_URL: z.url(),
  SUPABASE_JWT_SECRET: z.string().min(32).optional(),
  /** Server-only key for the DbModule client (bypasses RLS; Nest guards enforce access). */
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  /** Anon key: re-checks a current password on an isolated client (R-ACC-02..04); unset = service key. */
  SUPABASE_ANON_KEY: optionalSecret,
  /** SAR-based latest-rates endpoint (docs/08 §4); a keyed ExchangeRate-API URL also works. */
  FX_API_URL: z.url().default('https://open.er-api.com/v6/latest/SAR'),
  /** Graph API base. No default: local/e2e = tools/wa-stub; only production names graph.facebook.com. */
  WA_API_BASE: z.preprocess(blankIsUnset, z.url().optional()),
  WA_API_VERSION: z.string().regex(/^v\d+\.\d+$/).default('v21.0'),
  WA_PHONE_NUMBER_ID: optionalSecret,
  WA_WABA_ID: optionalSecret,
  WA_ACCESS_TOKEN: optionalSecret,
  /**
   * The Meta app that issued WA_ACCESS_TOKEN. Only the Resumable Upload API needs it (the sample
   * PDF of a document-header template, report_ready); without it that submit is 409 needs_app_id.
   */
  WA_APP_ID: optionalSecret,
  /** Meta app secret: X-Hub-Signature-256 of every webhook POST. */
  WA_APP_SECRET: optionalSecret,
  /** hub.verify_token answered by GET /webhooks/whatsapp. */
  WA_VERIFY_TOKEN: optionalSecret,
  /** Chat line (docs/12 §13.1): its phone-number id ALONE makes the webhook accept that line. */
  WA_CHAT_PHONE_NUMBER_ID: optionalSecret,
  /** Chat line's WABA: needed to SEND from it. */
  WA_CHAT_WABA_ID: optionalSecret,
  /** Chat line's token; falls back to WA_ACCESS_TOKEN under legacy only (never in numbers mode). */
  WA_CHAT_ACCESS_TOKEN: optionalSecret,
  /** Webhook secret of the chat line's Meta app; signatures may match either secret. */
  WA_CHAT_APP_SECRET: optionalSecret,
  /** Chat line's Meta app id: its PDF-header sample uploads (chatEnv) and the line check; no fallback to WA_APP_ID. */
  WA_CHAT_APP_ID: optionalSecret,
  /** Staging guard: only these E.164 numbers may receive anything; unset/blank = no restriction. */
  WA_ALLOWED_RECIPIENTS: z.preprocess(blankIsUnset, recipientList.optional()),
  /** false = the template sync and submit stop (Meta test credentials must not rewrite the registry). */
  WA_TEMPLATE_SYNC: z.preprocess(blankIsUnset, z.stringbool().default(true)),
  ...KAPSO_SHAPE, ...CRM_SHAPE, ...EVOLUTION_SHAPE,
  /** Expo push access token (only when the Expo project enforces push security). */
  EXPO_ACCESS_TOKEN: optionalSecret,
  /**
   * Expo push API base («https://exp.host» in production). No default on purpose: unset = admin
   * pushes are recorded but never leave the server (local, e2e), like WA_API_BASE.
   */
  EXPO_API_BASE: z.preprocess(blankIsUnset, z.url().optional()),
  ...WEB_PUSH_SHAPE,
  ...CALLS_SHAPE, ...GOOGLE_SHAPE,
  /** HMAC key of feedback links (>= 32 chars); unset means 503 and every public link is refused. */
  FEEDBACK_TOKEN_SECRET: z.preprocess(blankIsUnset, z.string().min(32).optional()),
  ...LOGIN_CODE_SHAPE, ...LIVEKIT_SHAPE, ...THREAD_REF_SHAPE,
  GIPHY_API_KEY: optionalSecret,
  ...STRIPE_SHAPE,
  ...STORAGE_SHAPE, ...SENDER_SHAPE, ...RECORDING_SHAPE, ...EVENTS_SHAPE, ...WORK_SHAPE,
  /**
   * How long the academy settings stay cached in memory (ms, default 30 s). A PATCH /settings on
   * this instance clears the cache at once; the TTL covers other instances and direct SQL writes.
   * e2e sets 0 (its specs write settings rows with SQL).
   */
  SETTINGS_CACHE_MS: z.preprocess(blankIsUnset, z.coerce.number().int().min(0).default(30_000)),
  /** How often the integration config is re-read (ms; integration-refresh.ts). Unset = SETTINGS_CACHE_MS, at least 60 s. */
  INTEGRATION_REFRESH_MS: z.preprocess(blankIsUnset, z.coerce.number().int().min(0).optional()),
  /** false = ignore the database's integration config (env only); vitest sets it so no boot reads it. */
  INTEGRATION_CONFIG_FROM_DB: z.preprocess(blankIsUnset, z.stringbool().default(true)),
  /**
   * Shortest password an admin may type for a login (POST /users, reset-password); generated ones
   * are at least as long. Keep it >= the project's Auth setting (supabase config minimum_password_length).
   */
  /** One database call's deadline (ms, default 15 s); a stall fails fast (common/db/db-timeout). */
  DB_TIMEOUT_MS: z.preprocess(
    blankIsUnset,
    z.coerce.number().int().min(1_000).max(120_000).default(DB_TIMEOUT_DEFAULT_MS),
  ),
  AUTH_PASSWORD_MIN_LENGTH: z.preprocess(blankIsUnset, z.coerce.number().int().min(6).max(72).default(8)),
});

export type Env = z.infer<typeof schema> & LineMode;

/**
 * The API's config. Called with no argument (every reader in app code): process.env with the
 * database's integration values on top (a non-empty DB value wins) and, in numbers mode only, the
 * numbers' line keys (envFrom). With an explicit source (tests, the import command): that source
 * alone. A DB value never makes this throw: a merge that fails falls back to env alone.
 */
export function loadEnv(source?: NodeJS.ProcessEnv): Env {
  if (source !== undefined) return schema.parse(source);
  return envFrom(numbersOverlay());
}

/** loadEnv() with these numbers' line keys and versions (null = legacy); parity compares both. */
export function envFrom(numbers: ReturnType<typeof numbersOverlay>): Env {
  for (const candidate of envCandidates(process.env, numbers?.values ?? null)) {
    const parsed = schema.safeParse(candidate);
    if (parsed.success) return numbers === null ? parsed.data : { ...parsed.data, linesFromNumbers: true, lineVersions: numbers.versions };
  }
  return schema.parse(process.env);
}

/**
 * The DB values that may go into the overlay: registry keys only, non-blank, each valid for its
 * own key in this schema. A bad one is dropped and `onBad` gets its KEY (never the value).
 */
export function validOverlay(raw: Readonly<Record<string, string>>, onBad: (key: string) => void): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!isIntegrationKey(key) || value.trim() === '') continue;
    if (schema.shape[key].safeParse(value).success && overlayPinned(key, value)) out[key] = value;
    else onBad(key);
  }
  return out;
}
