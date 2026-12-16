import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PushService } from '@/common/push/push.service';
import { crmErrorFrom } from '@/modules/messaging/whatsapp/drivers/crm/crm-http';
import { crmFailure } from '@/modules/messaging/whatsapp/drivers/crm/crm.fakes';
import type { MessageDispatch } from '@/modules/messaging/whatsapp/sender/message.dispatch';
import { MessageWorker } from '@/modules/messaging/whatsapp/sender/message.worker';
import { CRM_AUTH, CRM_RATE_LIMITED } from '@/modules/messaging/whatsapp/sender/send-plan';
import { dueMessage } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import type { SenderRepo } from '@/modules/messaging/whatsapp/sender/sender.repo';
import { templateRow } from '@/modules/messaging/whatsapp/whatsapp.fakes';

// docs/19 «crm driver» in the worker: a 429 waits (line paused this pass) without the token alarm.

const queries = {
  claim: vi.fn(),
  sent: vi.fn(),
  failure: vi.fn(),
  expire: vi.fn(),
  staffAtSend: vi.fn(),
};
const dispatch = { send: vi.fn(), ready: vi.fn(), multi: false };
const push = { notifyAdmins: vi.fn() };
const NOW = new Date('2026-10-02T08:00:00Z');
const answer = (status: number, code: string, extra: { retryAfter?: string; said?: string } = {}) =>
  crmErrorFrom({
    status,
    text: JSON.stringify(crmFailure(status, code, extra.said).body),
    retryAfter: extra.retryAfter ?? null,
  });

function worker() {
  return new MessageWorker(
    queries as unknown as SenderRepo,
    dispatch as unknown as MessageDispatch,
    push as unknown as PushService,
  );
}

describe('MessageWorker — crm failures', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    dispatch.ready.mockReturnValue(true);
    queries.claim.mockResolvedValue(1);
  });

  it('429: queued until Retry-After, try not counted, line paused, and NO «token refused» push', async () => {
    dispatch.send.mockRejectedValue(answer(429, 'rate_limited', { retryAfter: '30' }));
    await expect(worker().process({ row: dueMessage(), template: templateRow(), now: NOW, autoOn: true })).resolves.toBe('paused');
    expect(queries.failure).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ status: 'queued', error_code: CRM_RATE_LIMITED, attempts: 0 }));
    expect(push.notifyAdmins).not.toHaveBeenCalled();
  });

  it('401: the credential hold still pushes once (per line per day)', async () => {
    dispatch.send.mockRejectedValue(answer(401, 'unauthorized'));
    await expect(
      worker().process({ row: dueMessage(), template: templateRow(), now: NOW, autoOn: true }),
    ).resolves.toBe('paused');
    expect(queries.failure).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ error_code: CRM_AUTH }),
    );
    expect(push.notifyAdmins).toHaveBeenCalledTimes(1);
  });

  it('Meta refusing the CRM’s token (502 meta_error «Authentication Error»): held, uncounted, one push', async () => {
    dispatch.send.mockRejectedValue(answer(502, 'meta_error', { said: 'Meta API error: Authentication Error' }));
    const row = { row: dueMessage(), template: templateRow(), now: NOW, autoOn: true };
    await expect(worker().process(row)).resolves.toBe('paused');
    const held = { status: 'queued', error_code: CRM_AUTH, attempts: 0 };
    expect(queries.failure).toHaveBeenCalledWith(expect.any(String), expect.objectContaining(held));
    expect(push.notifyAdmins).toHaveBeenCalledTimes(1);
  });

  it('a failure is recorded first, then handed to the 132001 check with its key and line', async () => {
    const error = answer(502, 'meta_error');
    dispatch.send.mockRejectedValue(error);
    const w = worker();
    const check = vi.fn(async () => undefined);
    Object.assign(w, { missing: { check } });
    await expect(w.process({ row: dueMessage(), template: templateRow(), now: NOW, autoOn: true })).resolves.toBe('failed');
    expect(queries.failure).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ error_code: 'crm_meta_error' }));
    expect(check).toHaveBeenCalledWith({ key: 'booking_confirmation', line: 'notifications', error, now: NOW });
  });
});
