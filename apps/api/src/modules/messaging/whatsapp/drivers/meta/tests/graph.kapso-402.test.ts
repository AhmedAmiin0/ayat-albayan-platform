import { WA_ERROR } from '@ab/catalog';
import { isRetryableWaError, isWaPaymentHold } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { GraphEnv } from '@/config/env/env';
import { KAPSO_ENV, kapsoFetch } from '@/modules/messaging/whatsapp/drivers/kapso/kapso.fakes';
import { STUB_ENV } from '@/modules/messaging/whatsapp/whatsapp.fakes';
import { WaError } from '@/modules/messaging/whatsapp/whatsapp.types';
import { graphHttp, graphSend } from '@/modules/messaging/whatsapp/drivers/meta/graph';
import { WA_PAYMENT_HOLD } from '@/modules/messaging/whatsapp/sender/hold/payment-hold';
import { failurePlan } from '@/modules/messaging/whatsapp/sender/send-plan';

// Kapso's 402 for an empty balance is the account, not the message: Meta's payment code 131042,
// so the sender's payment hold keeps the row queued and uncounted until the balance is topped up.

const ANY = z.unknown();
const unpaid = (code: string) => ({ error: 'Not enough credits', code });

async function failure(status: number, body: unknown, env: GraphEnv = KAPSO_ENV) {
  const conn = { env, fetch: kapsoFetch({ status, body }).fetch, timeoutMs: 1_000 };
  const e = await graphSend(conn)
    .json({ path: 'x', schema: ANY })
    .catch((x: unknown) => x);
  if (!(e instanceof WaError)) throw new Error('expected a WaError');
  return e;
}

describe('Kapso 402: an empty balance is a payment hold', () => {
  it.each(['insufficient_credits', 'service_credits_exhausted'])('%s → 131042', async (code) => {
    const e = await failure(402, unpaid(code));
    expect(e.info).toMatchObject({ code: WA_ERROR.paymentIssue, status: 402 });
    expect(isWaPaymentHold(e.info.code)).toBe(true);
    expect(isRetryableWaError(e.info.code)).toBe(false);
    expect(e.message).toContain('Kapso balance');
    expect(e.message).toContain('Not enough credits');
  });

  it('the sender holds the row: queued, the try not counted', async () => {
    const error = await failure(402, unpaid('insufficient_credits'));
    const now = new Date('2026-12-01T08:00:00Z');
    const row = { created_at: now.toISOString(), expires_at: null };
    const plan = failurePlan({ error, attempts: 3, now, row });
    expect(plan).toMatchObject({ status: 'queued', error_code: WA_PAYMENT_HOLD, attempts: 2 });
  });

  it('every keyed call maps it, not only the send', async () => {
    const fetch = kapsoFetch({ status: 402, body: unpaid('insufficient_credits') }).fetch;
    const conn = { env: KAPSO_ENV, fetch, timeoutMs: 1_000 };
    const e = await graphHttp(conn)
      .json({ path: 'x', schema: ANY })
      .catch((x: unknown) => x);
    expect(e).toMatchObject({ info: { code: WA_ERROR.paymentIssue } });
  });

  it('another Kapso 402 service_* code stays as today (code null)', async () => {
    const e = await failure(402, unpaid('service_suspended'));
    expect(e.info).toMatchObject({ code: null, status: 402 });
    expect(e.message).toBe('WhatsApp HTTP 402');
  });

  it("a 402 body that is not Kapso's shape stays as today", async () => {
    const e = await failure(402, { error: 'x' });
    expect(e.info.code).toBeNull();
  });

  it("a Meta line's 402 with the same body is never rewritten", async () => {
    const e = await failure(402, unpaid('insufficient_credits'), STUB_ENV);
    expect(e.info.code).toBeNull();
  });

  it('a Kapso 401 is still the refused key, not a payment hold', async () => {
    const e = await failure(401, unpaid('insufficient_credits'));
    expect(e.info).toMatchObject({ credential: 'kapso', code: null });
  });
});
