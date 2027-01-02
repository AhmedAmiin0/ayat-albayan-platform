import { beforeEach, describe, expect, it } from 'vitest';
import { LineOutages } from '@/modules/messaging/whatsapp/sender/hold/line-outages';
import type { PaymentHoldRepo } from '@/modules/messaging/whatsapp/sender/hold/payment-hold.repo';
import {
  dispatch,
  job,
  payment,
  queries,
  reminder,
  repo,
  resetPaymentFakes,
  subjects,
  worker,
} from '@/modules/messaging/whatsapp/sender/hold/worker-payment.fakes';
import { RENEWAL_KEYS } from '@/modules/messaging/whatsapp/sender/automatic';
import { WaError } from '@/modules/messaging/whatsapp/whatsapp.types';

// A renewal's own failure is followed up by its job, so the admins get no «send it yourself». What
// stops the whole line still rings, also when a renewal meets it first.

const ADMIN = 'a0000000-0000-4000-8000-000000000001';
const PACKAGE = '5b000000-0000-4000-8000-000000000001';
const renewal = (id: string, over = {}) =>
  reminder(id, { dedup_key: `${RENEWAL_KEYS.link}${PACKAGE}`, ...over });

const refused = (code: number) => new WaError(`(#${code}) refused`, { code, status: 400 });
const TIMED_OUT = new WaError('timeout', {
  code: null,
  status: 0,
  uncertain: true,
  timedOut: true,
});
const DOWN = new WaError('WhatsApp HTTP 503', { code: null, status: 503, lineDown: true });
const TOKEN = new WaError('Error validating access token', { code: 190, status: 401 });
const CRM_PAYMENT = new WaError('CRM HTTP 502 meta_error', {
  code: null,
  status: 502,
  crmCode: 'meta_error',
  details: 'Meta API error: (#131042) payment issue',
});

function workerWithHolds() {
  const w = worker();
  w.outages = new LineOutages(repo as unknown as PaymentHoldRepo);
  return w;
}

describe('MessageWorker: a renewal message that fails alone', () => {
  beforeEach(resetPaymentFakes);

  it.each([
    ['held back by Meta', refused(131049), '131049'],
    ['not on WhatsApp', refused(131026), '131026'],
    ['a timeout', TIMED_OUT, 'uncertain'],
  ])('%s: the row fails, no push to the admins', async (_, error, error_code) => {
    dispatch.send.mockRejectedValue(error);
    await expect(workerWithHolds().process(job(renewal('m-1')))).resolves.toBe('failed');
    const failed = expect.objectContaining({ status: 'failed', error_code });
    expect(queries.failure).toHaveBeenCalledWith('m-1', failed);
    expect(subjects()).toEqual([]);
  });

  it('another message with the same failure still pushes, also one a person sent', async () => {
    dispatch.send.mockRejectedValue(refused(131049));
    const w = workerWithHolds();
    await w.process(job(reminder('m-1')));
    await w.process(job(renewal('m-2', { created_by: ADMIN })));
    expect(subjects()).toEqual([
      expect.stringMatching(/^m-1:\d+$/),
      expect.stringMatching(/^m-2:\d+$/),
    ]);
  });
});

describe('MessageWorker: a renewal message that meets a stopped line', () => {
  beforeEach(resetPaymentFakes);

  it.each([
    ['the provider is down', DOWN, 'whatsapp_outage:notifications:2026-10-30T08'],
    ['Meta wants a payment method', payment, 'whatsapp_payment:2026-10-30'],
    ['the token is refused', TOKEN, 'whatsapp_auth:2026-10-30'],
  ])('%s: the line’s alarm, once', async (_, error, subject) => {
    dispatch.send.mockRejectedValue(error);
    await expect(workerWithHolds().process(job(renewal('m-1')))).resolves.toBe('paused');
    expect(subjects()).toEqual([subject]);
  });

  it('timeouts in a row: the line’s alarm comes with the one that holds it', async () => {
    dispatch.send.mockRejectedValue(TIMED_OUT);
    const w = workerWithHolds();
    await w.process(job(renewal('m-1')));
    await w.process(job(renewal('m-2')));
    expect(subjects()).toEqual([]);
    await expect(w.process(job(renewal('m-3')))).resolves.toBe('paused');
    expect(subjects()).toContain('whatsapp_outage:notifications:2026-10-30T08');
  });

  it('a payment refusal behind the CRM has no line hold: the row’s push is its only alarm', async () => {
    dispatch.send.mockRejectedValue(CRM_PAYMENT);
    await expect(workerWithHolds().process(job(renewal('m-1')))).resolves.toBe('failed');
    expect(subjects()).toEqual([expect.stringMatching(/^m-1:\d+$/)]);
  });
});
