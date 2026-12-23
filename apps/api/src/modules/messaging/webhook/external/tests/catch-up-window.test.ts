import { describe, expect, it } from 'vitest';
import {
  DAY_READ_EVERY_MS,
  DayReads,
  QUICK_OVERLAP_MS,
  quickSince,
} from '@/modules/messaging/webhook/external/catch-up-window';

const NOW = new Date('2026-12-20T12:00:00Z');
const ago = (ms: number) => new Date(NOW.getTime() - ms);
const MIN = 60_000;

describe('quickSince: the catch-up runs between two day reads', () => {
  it('from the newest stored message less the overlap', () => {
    expect(quickSince(ago(5 * MIN), NOW)).toEqual(ago(5 * MIN + QUICK_OVERLAP_MS));
  });

  it('never further back than the last day read could miss (an hour and the overlap)', () => {
    const reach = ago(DAY_READ_EVERY_MS + QUICK_OVERLAP_MS);
    expect(quickSince(ago(3 * 86_400_000), NOW)).toEqual(reach);
    expect(quickSince(null, NOW)).toEqual(reach);
    expect(reach).toEqual(ago(75 * MIN));
  });
});

describe('DayReads: one day read an hour per number', () => {
  it('due at first, then an hour after the last one that finished', () => {
    const reads = new DayReads();
    expect(reads.due('n1', NOW)).toBe(true);
    reads.done('n1', NOW);
    expect(reads.due('n1', new Date(NOW.getTime() + 59 * MIN))).toBe(false);
    expect(reads.due('n2', NOW)).toBe(true);
    expect(reads.due('n1', new Date(NOW.getTime() + 60 * MIN))).toBe(true);
  });
});
