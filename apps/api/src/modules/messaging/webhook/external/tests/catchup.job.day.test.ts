import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setNumbersOverlay } from '@/common/configuration/integrations/numbers-overlay';
import { fakeQueries } from '@/modules/messaging/webhook/tests/webhook.fakes';
import { ExternalCatchUpJob } from '@/modules/messaging/webhook/external/external-catchup.job';
import { externalServices, kapsoOverlay } from './external.fakes';
import type { ExternalRepo } from '@/modules/messaging/webhook/external/external.repo';
import type { KapsoHistory } from '@/modules/messaging/webhook/external/kapso-history';

// The last day is re-read once an hour (a message the webhook lost is still found); the runs
// between read from the newest stored message less 15 min.

const NOW = new Date('2026-12-20T12:00:00Z');
const MIN = 60_000;
const at = (min: number) => new Date(NOW.getTime() + min * MIN);
const NEWEST = at(-2);

function rig() {
  const x = externalServices(fakeQueries());
  const job = new ExternalCatchUpJob(
    x.ext as unknown as ExternalRepo,
    x.store,
    x.kapso as unknown as KapsoHistory,
  );
  x.ext.newestExternal.mockResolvedValue(NEWEST);
  x.kapso.outbound.mockResolvedValue({ messages: [], after: undefined });
  const sinces = () => x.kapso.outbound.mock.calls.map((c) => (c[1] as { since: string }).since);
  return { ...x, job, sinces };
}

beforeEach(() => kapsoOverlay());
afterEach(() => {
  setNumbersOverlay(null);
  vi.restoreAllMocks();
});

it('a day read first, quick runs for the next hour, then a day read again', async () => {
  const x = rig();
  for (const min of [0, 10, 50, 60]) await x.job.runOnce(at(min));
  expect(x.sinces()).toEqual([
    at(-24 * 60).toISOString(),
    new Date(NEWEST.getTime() - 15 * MIN).toISOString(),
    new Date(NEWEST.getTime() - 15 * MIN).toISOString(),
    at(60 - 24 * 60).toISOString(),
  ]);
});

it('a day read that failed is tried again on the next run', async () => {
  vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  const x = rig();
  x.kapso.outbound.mockRejectedValueOnce(new Error('WhatsApp HTTP 503'));
  await x.job.runOnce(at(0));
  await x.job.runOnce(at(10));
  expect(x.sinces()).toEqual([at(-24 * 60).toISOString(), at(10 - 24 * 60).toISOString()]);
});
