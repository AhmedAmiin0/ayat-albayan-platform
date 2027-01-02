import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StatusEvent } from '@/modules/messaging/webhook/webhook.events';
import { outbound, services } from '@/modules/messaging/webhook/tests/webhook.fakes';

// The CRM reports a failure once, and its answer to our send may come after it: the failure then
// names a message id no row holds yet. It is looked up once more, off the request.

const WAMID = 'wamid.EARLY-1234';
const failed: StatusEvent = {
  waMessageId: WAMID,
  status: 'failed',
  at: new Date('2026-10-03T13:00:00Z'),
  errorCode: '131049',
  errorText: 'not delivered',
  conversationId: null,
  pricingCategory: null,
  crm: { conversationId: 'c-1' },
};

/** The service with its pause held open: `pass()` ends it and lets the second look finish. */
function early() {
  const s = services();
  let open = (): void => undefined;
  const gate = new Promise<void>((done) => {
    open = done;
  });
  const wait = vi.fn(() => gate);
  s.statuses.wait = wait;
  const pass = async () => {
    open();
    await new Promise((done) => setImmediate(done));
  };
  return { ...s, wait, pass };
}

let log: ReturnType<typeof vi.spyOn>;
let error: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

describe('StatusService: a failure from the CRM for an id no row holds', () => {
  it('the failure arrives before the id is stored: the row ends failed with 131049', async () => {
    const s = early();
    await s.statuses.handle(failed);
    expect(s.wait).toHaveBeenCalledExactlyOnceWith(10_000);
    expect(s.queries.moveStatus).not.toHaveBeenCalled();
    s.queries.outboundByWaId.mockResolvedValue(outbound({ status: 'sent' }));
    await s.pass();
    expect(s.queries.moveStatus).toHaveBeenCalledExactlyOnceWith({
      id: 'msg-out-1',
      from: 'sent',
      patch: expect.objectContaining({ status: 'failed', error_code: '131049' }),
    });
  });

  it('still unknown: looked up once more only, then dropped and logged without the whole id', async () => {
    const s = early();
    await s.statuses.handle(failed);
    await s.pass();
    expect(s.queries.outboundByWaId).toHaveBeenCalledTimes(2);
    expect(s.wait).toHaveBeenCalledTimes(1);
    expect(s.queries.moveStatus).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('1234'));
    expect(log).not.toHaveBeenCalledWith(expect.stringContaining(WAMID));
  });

  it('the second look fails: logged, nothing thrown', async () => {
    const s = early();
    await s.statuses.handle(failed);
    s.queries.outboundByWaId.mockRejectedValue(new Error('db down'));
    await s.pass();
    expect(error).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('db down'));
  });

  it('a row that holds the id moves at once, without a second look', async () => {
    const s = early();
    s.queries.outboundByWaId.mockResolvedValue(outbound({ status: 'sent' }));
    await s.statuses.handle(failed);
    expect(s.queries.moveStatus).toHaveBeenCalledTimes(1);
    expect(s.wait).not.toHaveBeenCalled();
  });
});

describe('StatusService: any other status for an id no row holds', () => {
  const { crm, ...meta } = failed;

  it.each([
    ['delivered, from the CRM', { ...failed, status: 'delivered' as const }],
    ['failed, from Meta or Kapso', meta],
  ])('%s: as before, never looked up again', async (_, event) => {
    const s = early();
    await s.statuses.handle(event);
    await s.pass();
    expect(s.wait).not.toHaveBeenCalled();
    expect(s.queries.outboundByWaId).toHaveBeenCalledTimes(1);
    expect(s.crm.adopt).toHaveBeenCalledTimes(event.status === 'delivered' ? 1 : 0);
  });
});
