import { backoff, isRetryableWaError, MAX_SEND_ATTEMPTS } from '@ab/shared';
import type { FailurePlan } from '@/modules/messaging/whatsapp/sender/send-plan';
import type { WaError } from '@/modules/messaging/whatsapp/whatsapp.types';

/** messages.error_code while the CRM's rate limit (429) holds the row until its Retry-After. */
export const CRM_RATE_LIMITED = 'crm_rate_limited';

/** Meta's code inside the message the CRM passes on: «Meta API error: (#131000) …». */
const META_CODE = /\(#(\d+)\)/;

interface CrmPlanInput {
  info: WaError['info'] | null;
  /** This try included (the claim's +1). */
  attempts: number;
  now: Date;
  error_text: string;
  /** errorCode(error): crm_<code>. */
  error_code: string;
}

/**
 * Meta refused every try with an outage or throttling code: nothing was sent (the CRM answers
 * meta_error only then), so the row retries like one on a meta line. No code read: fails at once.
 */
function metaOutage(info: WaError['info']): boolean {
  const code = info.crmCode === 'meta_error' ? META_CODE.exec(info.details ?? '')?.[1] : undefined;
  return code !== undefined && isRetryableWaError(Number(code));
}

const retriesLeft = (c: CrmPlanInput & { info: WaError['info'] }): boolean =>
  metaOutage(c.info) && c.attempts < MAX_SEND_ATTEMPTS;

/**
 * The crm driver's own outcomes (docs/19), after the uncertain and auth checks: a 429 waits for its
 * Retry-After with the try not counted (not the message's fault); a Meta outage behind meta_error
 * retries with backoff; any other CRM code (meta_error, template_malformed, a 4xx) fails at once:
 * nothing was sent and the same body fails again. null = not a CRM answer.
 */
export function crmPlan(c: CrmPlanInput): FailurePlan | null {
  const { info, error_text } = c;
  if (!info) return null;
  const at = (ms: number) => new Date(c.now.getTime() + ms).toISOString();
  if (info.retryAfterMs) {
    const attempts = Math.max(0, c.attempts - 1);
    const rate = { error_code: CRM_RATE_LIMITED, error_text, attempts };
    return { status: 'queued', next_attempt_at: at(info.retryAfterMs), ...rate };
  }
  const { error_code } = c;
  if (retriesLeft({ ...c, info })) {
    const next_attempt_at = at(backoff(c.attempts));
    return { status: 'queued', next_attempt_at, error_code, error_text };
  }
  return info.crmCode ? { status: 'failed', next_attempt_at: null, error_code, error_text } : null;
}
