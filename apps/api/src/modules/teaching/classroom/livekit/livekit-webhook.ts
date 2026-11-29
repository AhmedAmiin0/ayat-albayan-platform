import { createHash, createHmac } from 'node:crypto';
import { z } from 'zod';
import type { LivekitEnv } from '@/config/env/env';
import { parseJson } from '@/common/infra/cache/cache-store';
import { safeEqual } from '@/common/infra/crypto/safe-equal';

// LiveKit signs every webhook POST with a JWT in the Authorization header (no "Bearer"): HS256
// with the API secret, iss = API key, and a `sha256` claim = base64 (standard) of sha256(body).

const SKEW_S = 60;

interface WebhookCheck {
  rawBody: Buffer | undefined;
  authorization: string | undefined;
  config: Pick<LivekitEnv, 'apiKey' | 'apiSecret'>;
  now: Date;
}

const signedHeader = z.object({ alg: z.literal('HS256') });

const webhookClaims = z.object({
  iss: z.string(),
  sha256: z.string(),
  exp: z.number().catch(Infinity),
  nbf: z.number().catch(-Infinity),
});
type WebhookClaims = z.infer<typeof webhookClaims>;

const jwtParts = z.tuple([z.string(), z.string(), z.string()]).rest(z.string());

const jsonOf = (part: string): unknown =>
  parseJson(Buffer.from(part, 'base64url').toString('utf8'))?.value;

/** The claims of an HS256 token signed with `secret`; null when the signature does not hold. */
function signedClaims(token: string, secret: string): WebhookClaims | null {
  const parts = jwtParts.safeParse(token.split('.'));
  if (!parts.success) return null;
  const [head, body, sig] = parts.data;
  const expected = createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url');
  const signed = signedHeader.safeParse(jsonOf(head)).success && safeEqual(sig, expected);
  const claims = webhookClaims.safeParse(signed ? jsonOf(body) : null);
  return claims.success ? claims.data : null;
}

/** Within nbf..exp (a minute of clock skew either way); absent bounds do not bind. */
function fresh(claims: WebhookClaims, now: Date): boolean {
  const nowS = Math.floor(now.getTime() / 1000);
  return claims.exp + SKEW_S >= nowS && claims.nbf - SKEW_S <= nowS;
}

function matches(claims: WebhookClaims, body: Buffer, input: WebhookCheck): boolean {
  const digest = createHash('sha256').update(body).digest('base64');
  const trusted = claims.iss === input.config.apiKey && fresh(claims, input.now);
  return trusted && safeEqual(claims.sha256, digest);
}

/** Is this POST really from our LiveKit, about exactly these bytes, and still fresh? */
export function verifyWebhook(input: WebhookCheck): boolean {
  const token = input.authorization?.replace(/^Bearer\s+/i, '').trim() ?? '';
  const claims = signedClaims(token, input.config.apiSecret);
  if (!input.rawBody || !claims) return false;
  return matches(claims, input.rawBody, input);
}

/** What an egress event means for its lesson_recordings row; null = nothing to change. */
interface EgressOutcome {
  egressId: string;
  status: 'done' | 'failed';
  endedAt: string;
  error: string | null;
  /** The egress' room (`lesson-<id>` / `meeting-<id>`), recorded again if people remain. */
  room: string | null;
  /** The uploaded file's size in bytes, when the egress result carries it. */
  sizeBytes?: number;
}

const DONE = ['EGRESS_COMPLETE', 'EGRESS_LIMIT_REACHED', '3', '6'];
const FAILED = ['EGRESS_FAILED', 'EGRESS_ABORTED', '4', '5'];
const OUTCOME = new Map<string, EgressOutcome['status']>([
  ...DONE.map((s) => [s, 'done'] as const),
  ...FAILED.map((s) => [s, 'failed'] as const),
]);
const NS_PER_MS = 1_000_000n;

const infoRecord = z.record(z.string(), z.unknown());
type EgressInfo = z.infer<typeof infoRecord>;

const egressEvent = z.object({
  event: z.enum(['egress_ended', 'egress_updated']),
  egressInfo: infoRecord.nullish(),
  egress_info: infoRecord.nullish(),
});

const fileResults = z.tuple([z.object({ size: z.unknown() })]).rest(z.unknown());
const DIGITS = /^\d+$/;

const str = (v: unknown): string | null =>
  typeof v === 'string' || typeof v === 'number' ? String(v) : null;

/** LiveKit sends camelCase; the snake_case twin is read when the camelCase key is absent. */
const field = (info: EgressInfo, [camel, snake]: [string, string]): string | null =>
  str(info[camel] ?? info[snake]);

/** endedAt is Unix nanoseconds (a JSON string); falls back to `now`. */
function endedAtOf(info: EgressInfo, now: Date): string {
  const s = field(info, ['endedAt', 'ended_at']);
  if (!s || !DIGITS.test(s) || s === '0') return now.toISOString();
  return new Date(Number(BigInt(s) / NS_PER_MS)).toISOString();
}

/** The EgressInfo of an egress_ended / egress_updated event, else an empty one. */
function egressInfoOf(event: unknown): EgressInfo {
  const parsed = egressEvent.safeParse(event);
  return parsed.success ? (parsed.data.egressInfo ?? parsed.data.egress_info ?? {}) : {};
}

/** The first file result's size (LiveKit sends int64 as a JSON string); absent when unusable. */
function sizeOf(info: EgressInfo): { sizeBytes: number } | Record<string, never> {
  const files = fileResults.safeParse(info.fileResults ?? info.file_results);
  const raw = files.success ? str(files.data[0].size) : null;
  return raw !== null && DIGITS.test(raw) && Number.isSafeInteger(Number(raw))
    ? { sizeBytes: Number(raw) }
    : {};
}

type Detail = (info: EgressInfo, status: string) => Pick<EgressOutcome, 'error' | 'sizeBytes'>;

const DETAIL: Record<EgressOutcome['status'], Detail> = {
  done: (info) => ({ error: null, ...sizeOf(info) }),
  failed: (info, status) => ({ error: (str(info.error) ?? status).slice(0, 500) }),
};

/**
 * egress_ended / egress_updated with a terminal status; camelCase (LiveKit) and snake_case read.
 */
export function egressOutcome(event: unknown, now: Date): EgressOutcome | null {
  const info = egressInfoOf(event);
  const egressId = field(info, ['egressId', 'egress_id']);
  const status = str(info.status) ?? '';
  const kind = OUTCOME.get(status);
  if (!egressId || !kind) return null;
  return {
    egressId,
    status: kind,
    endedAt: endedAtOf(info, now),
    room: field(info, ['roomName', 'room_name']),
    ...DETAIL[kind](info, status),
  };
}
