import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setNumbersOverlay } from '@/common/configuration/integrations/numbers-overlay';
import { FLOOR } from '@/modules/messaging/webhook/external/external-catchup.job';
import { kapsoOverlay } from '@/modules/messaging/webhook/external/tests/external.fakes';
import { catchUpRig, NOW } from './inbound.fakes';

// After the week read: the last day once an hour (a message the webhook lost is still found),
// and between those the runs read from the newest inbound row less 15 min, at most 75 min back.

const MIN = 60_000;
const at = (min: number) => new Date(NOW.getTime() + min * MIN);
const NEWEST = at(-2);
const iso = (d: Date) => d.toISOString();

function rig() {
  const x = catchUpRig();
  vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  x.repo.newestInbound.mockResolvedValue(NEWEST);
  const sinces = () =>
    x.kapso.inbound.mock.calls.map((c) => (c[1] as { since: string }).since);
  return { ...x, sinces };
}

beforeEach(() => kapsoOverlay());
afterEach(() => {
  setNumbersOverlay(null);
  vi.restoreAllMocks();
});

it('the week, a day read, quick runs for an hour, then a day read again', async () => {
  const x = rig();
  for (const min of [0, 10, 20, 60, 70]) await x.job.runOnce(at(min));
  const quick = iso(new Date(NEWEST.getTime() - 15 * MIN));
  expect(x.sinces()).toEqual([
    iso(FLOOR),
    iso(at(10 - 24 * 60)),
    quick,
    iso(at(60 - 75)),
    iso(at(70 - 24 * 60)),
  ]);
});

it('a day read that failed is tried again on the next run', async () => {
  const x = rig();
  await x.job.runOnce(at(0));
  x.kapso.inbound.mockRejectedValueOnce(new Error('WhatsApp HTTP 503'));
  await x.job.runOnce(at(10));
  await x.job.runOnce(at(20));
  expect(x.sinces().slice(1)).toEqual([iso(at(10 - 24 * 60)), iso(at(20 - 24 * 60))]);
});
