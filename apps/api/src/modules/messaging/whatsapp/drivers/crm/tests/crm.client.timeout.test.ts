import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FetchLike } from '@/modules/messaging/whatsapp/drivers/meta/graph';
import { CrmWhatsappClient } from '@/modules/messaging/whatsapp/drivers/crm/crm.client';
import { CRM_ENV } from '@/modules/messaging/whatsapp/drivers/crm/crm.fakes';
import { WaError } from '@/modules/messaging/whatsapp/whatsapp.types';

// The CRM finishes a send after the request was aborted, so POST /messages waits 45 s; its template
// re-sync goes one by one, so it waits 60 s. Every other CRM call keeps 15 s.

const TO = '+966500000001';

/** Never answers: only the call's own deadline ends it. */
const hang: FetchLike = (_url, init) =>
  new Promise((_, reject) => {
    init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
  });

/** The call's outcome so far: pending until it settles. */
function watch(p: Promise<unknown>) {
  const seen: { error: unknown; settled: boolean } = { error: null, settled: false };
  p.then(
    () => Object.assign(seen, { settled: true }),
    (error: unknown) => Object.assign(seen, { error, settled: true }),
  );
  return seen;
}

const client = () => new CrmWhatsappClient(CRM_ENV, { fetch: hang });

describe('CrmWhatsappClient deadlines', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('a send is still waiting at 15 s and times out at 45 s', async () => {
    const seen = watch(client().sendText({ to: TO, text: 'نعم' }));
    await vi.advanceTimersByTimeAsync(15_001);
    expect(seen.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(seen.settled).toBe(true);
    expect(seen.error).toBeInstanceOf(WaError);
    expect(seen.error).toMatchObject({ info: { timedOut: true, uncertain: true } });
  });

  it('a send just under 45 s is not cut off', async () => {
    const seen = watch(client().sendText({ to: TO, text: 'نعم' }));
    await vi.advanceTimersByTimeAsync(44_900);
    expect(seen.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(seen.settled).toBe(true);
  });

  it('any other CRM call still times out at 15 s', async () => {
    const seen = watch(client().getTemplates('stored'));
    await vi.advanceTimersByTimeAsync(14_900);
    expect(seen.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(seen.settled).toBe(true);
    expect(seen.error).toMatchObject({ info: { timedOut: true } });
  });

  it('a template re-sync is still waiting at 59 s and times out at 60 s', async () => {
    const seen = watch(client().getTemplates());
    await vi.advanceTimersByTimeAsync(59_000);
    expect(seen.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1_100);
    expect(seen.error).toMatchObject({ info: { timedOut: true } });
  });

  it('an explicit timeout applies to the send too', async () => {
    const c = new CrmWhatsappClient(CRM_ENV, { fetch: hang, timeoutMs: 1_000 });
    const seen = watch(c.sendText({ to: TO, text: 'نعم' }));
    await vi.advanceTimersByTimeAsync(1_100);
    expect(seen.settled).toBe(true);
  });
});
