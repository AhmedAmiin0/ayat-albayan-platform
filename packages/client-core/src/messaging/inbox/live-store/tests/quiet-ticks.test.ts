import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chatLiveKey } from '../../inbox-live';
import type { LiveRow } from '../../live-rows';
import { createInboxLive } from '../live-store';

// docs/44 K1: a sent or delivered tick of a row the chats list already shows as its last message
// is patched in place; the list and the badge are not read again for it (a tick moves no unread
// count, no order and no the last activity). Anything else re-reads as before.

const OPEN = '+966500000001';
const row = (s: LiveRow['s'], d: LiveRow['d'] = 'outbound'): LiveRow => ({
  id: 'a',
  s,
  d,
  at: '2026-11-07T10:00:00Z',
});

function setup(holds: boolean) {
  const live = createInboxLive();
  const targets = {
    chat: vi.fn(),
    list: vi.fn(),
    badge: vi.fn(),
    rows: vi.fn(),
    holds: vi.fn(() => holds),
  };
  live.bind(targets);
  live.watch(chatLiveKey(OPEN));
  live.watch('list');
  return { live, targets };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('createInboxLive: a tick the list already holds', () => {
  it.each(['sent', 'delivered'] as const)('%s: the chat re-reads, the list and badge do not', async (s) => {
    const { live, targets } = setup(true);
    live.changed({ phone: OPEN, rows: [row(s)] });
    await vi.runAllTimersAsync();
    expect(targets.holds).toHaveBeenCalledWith(OPEN, [row(s)]);
    expect(targets.chat).toHaveBeenCalledWith(OPEN);
    expect(targets.list).not.toHaveBeenCalled();
    expect(targets.badge).not.toHaveBeenCalled();
  });

  it.each([
    ['a read tick (it moves the last activity)', [row('read')]],
    ['a queued row (a new message or a claim)', [row('queued')]],
    ['an inbound row', [row('delivered', 'inbound')]],
  ])('%s: the list and the badge re-read', async (_, rows: LiveRow[]) => {
    const { live, targets } = setup(true);
    live.changed({ phone: OPEN, rows });
    await vi.runAllTimersAsync();
    expect(targets.list).toHaveBeenCalledTimes(1);
    expect(targets.badge).toHaveBeenCalledTimes(1);
  });

  it('a tick of a row the list does not hold: the list and the badge re-read', async () => {
    const { live, targets } = setup(false);
    live.changed({ phone: OPEN, rows: [row('delivered')] });
    await vi.runAllTimersAsync();
    expect(targets.list).toHaveBeenCalledTimes(1);
    expect(targets.badge).toHaveBeenCalledTimes(1);
  });
});
