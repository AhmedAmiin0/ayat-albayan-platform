import { MAX_SEND_ATTEMPTS } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { crmErrorFrom } from '@/modules/messaging/whatsapp/drivers/crm/crm-http';
import { CRM_AUTH, CRM_RATE_LIMITED, errorCode, failurePlan, UNCERTAIN } from '@/modules/messaging/whatsapp/sender/send-plan';
import { graphHttpError } from '@/modules/messaging/whatsapp/templates/catalog/template.mapper';
import { crmUnsupported } from '@/modules/messaging/whatsapp/drivers/crm/crm.client';

// docs/19 «crm driver»: what a CRM failure leads to in the sender, and in the template routes.

const NOW = new Date('2026-10-25T08:00:00Z');
const crm = (status: number, code: string, retryAfter: string | null = null) =>
  crmErrorFrom({ status, text: JSON.stringify({ error: { code, message: `${code} says no` } }), retryAfter });
const plan = (error: unknown, attempts = 1) => failurePlan({ error, attempts, now: NOW });
/** The CRM's 502 when Meta refused every try: Meta's own message, «(#code) …», passed on. */
const metaSaid = (message: string, code = 'meta_error') => {
  const text = JSON.stringify({ error: { code, message } });
  return crmErrorFrom({ status: 502, text, retryAfter: null });
};
const OUTAGE = 'Meta API error: (#131000) Something went wrong';

describe('failurePlan on the crm driver: a Meta outage behind meta_error', () => {
  it('(#131000): queued with backoff, the try counted, until the last try fails', () => {
    expect(plan(metaSaid(OUTAGE))).toEqual({
      status: 'queued',
      next_attempt_at: '2026-10-25T08:01:00.000Z',
      error_code: 'crm_meta_error',
      error_text: expect.stringContaining('(#131000)'),
    });
    const second = plan(metaSaid(OUTAGE), 2);
    expect(second).toMatchObject({ status: 'queued', next_attempt_at: '2026-10-25T08:05:00.000Z' });
    const last = plan(metaSaid(OUTAGE), MAX_SEND_ATTEMPTS);
    expect(last).toMatchObject({ status: 'failed', next_attempt_at: null });
  });

  it('a per-message code (#131026, #132001) or no code in the text: failed at once', () => {
    const said = [
      'Meta API error: (#131026) Message undeliverable',
      'Meta API error: (#132001) no template',
      'Meta API error: boom',
    ];
    for (const s of said) {
      expect(plan(metaSaid(s))).toMatchObject({ status: 'failed', error_code: 'crm_meta_error' });
    }
  });

  it('a reminder whose next try would come after the lesson starts fails now', () => {
    const row = { expires_at: '2026-10-25T08:00:59Z' };
    const late = failurePlan({ error: metaSaid(OUTAGE), attempts: 1, now: NOW, row });
    expect(late).toMatchObject({ status: 'failed', error_code: 'crm_meta_error' });
  });

  it('another CRM code never reads a Meta code out of its text', () => {
    const malformed = metaSaid(OUTAGE, 'template_malformed');
    const failed = { status: 'failed', error_code: 'crm_template_malformed' };
    expect(plan(malformed)).toMatchObject(failed);
  });
});

describe('failurePlan on the crm driver', () => {
  it('401 / 403: an auth hold, queued 15 min as crm_auth, the try not counted', () => {
    for (const status of [401, 403]) {
      expect(plan(crm(status, status === 401 ? 'unauthorized' : 'forbidden'), 2)).toEqual({
        status: 'queued', next_attempt_at: '2026-10-25T08:15:00.000Z', error_code: CRM_AUTH, error_text: expect.any(String), attempts: 1,
      });
    }
  });

  it('429: queued until Retry-After, the try not counted, even on the last attempt', () => {
    expect(plan(crm(429, 'rate_limited', '30'), 3)).toMatchObject({
      status: 'queued', next_attempt_at: '2026-10-25T08:00:30.000Z', error_code: CRM_RATE_LIMITED, attempts: 2,
    });
    expect(plan(crm(429, 'rate_limited', 'nonsense'))).toMatchObject({ next_attempt_at: '2026-10-25T08:01:00.000Z' });
  });

  it('502 meta_error, 500 template_malformed, a 4xx: failed at once with the CRM code and its message', () => {
    expect(plan(crm(502, 'meta_error'))).toEqual({ status: 'failed', next_attempt_at: null, error_code: 'crm_meta_error', error_text: expect.stringContaining('meta_error says no') });
    expect(plan(crm(500, 'template_malformed'))).toMatchObject({ status: 'failed', error_code: 'crm_template_malformed' });
    expect(plan(crm(400, 'bad_request'))).toMatchObject({ status: 'failed', error_code: 'crm_bad_request' });
    // The CRM's own WhatsApp connection is down: the line, not the message (held like a refused key).
    expect(plan(crm(400, 'whatsapp_not_configured'))).toMatchObject({ status: 'queued', error_code: 'crm_auth' });
  });

  it('500 internal / another 5xx: uncertain; a 503 page: the CRM is down (lane held)', () => {
    expect(plan(crm(500, 'internal'))).toMatchObject({ status: 'failed', error_code: UNCERTAIN });
    expect(plan(crmErrorFrom({ status: 504, text: 'late', retryAfter: null }))).toMatchObject({ status: 'failed', error_code: UNCERTAIN });
    expect(plan(crmErrorFrom({ status: 503, text: 'down', retryAfter: null }))).toMatchObject({ status: 'queued', error_code: 'wa_line_down' });
    expect(errorCode(crm(404, 'not_found'))).toBe('crm_not_found');
  });
});

describe('graphHttpError on the crm driver', () => {
  it('a refused CRM key → 502 crm_auth; an unsupported call → 409 crm_managed', () => {
    expect([graphHttpError(crm(401, 'unauthorized')).getStatus(), graphHttpError(crm(401, 'unauthorized')).getResponse()]).toEqual([
      502,
      { code: 'crm_auth', message: 'crm_auth' },
    ]);
    expect(graphHttpError(crmUnsupported('the template list')).getStatus()).toBe(409);
  });
});
