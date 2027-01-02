import { describe, expect, it } from 'vitest';
import type { HeldPaper } from '../../paper-state';
import { kind } from '../../tests/kind.fixture';
import { ownPapersChip, papersChip } from '../papers-chip';
import { papersChipSchema } from '../papers-chip.schemas';
import { clock, office, paper, waiting } from './papers-chip.fixture';

const kinds = [
  kind('identity', { keep_months: 12 }),
  kind('contract', { keep_months: 60 }),
  kind('ijazah', { keep_months: null }),
  kind('off', { keep_months: 0, active: false, required: false }),
];
/** Today is 22 December 2026, so an identity paper is past its time from this last day back. */
const GONE = '2025-12-21';
const input = (ended_on: string | null, papers: HeldPaper[], replaced: string[] = []) => ({
  ...{ kinds, papers, replaced, contracts: [] },
  owner: { ...office, ended_on },
});
const chip = (...given: Parameters<typeof input>) => papersChip(input(...given), clock);
const all = [paper('identity'), paper('contract'), paper('ijazah')];

describe('papersChip: somebody who has left', () => {
  it('counts the papers whose keep time is over, the replaced ones too', () => {
    expect(chip(GONE, all)).toEqual({ state: 'past_keep', count: 1 });
    expect(chip(GONE, all, ['identity', 'identity', 'contract'])).toEqual({
      ...{ state: 'past_keep', count: 3 },
    });
    expect(chip(GONE, [], ['identity'])).toEqual({ state: 'past_keep', count: 1 });
  });

  it('counts one that was never accepted, and one of a kind switched off', () => {
    expect(chip(GONE, [waiting('identity')])).toEqual({ state: 'past_keep', count: 1 });
    expect(chip('2026-12-21', [paper('off')])).toEqual({ state: 'past_keep', count: 1 });
  });

  it('is complete until then, without papers, and for a kind nobody knows', () => {
    expect(chip('2025-12-22', all, ['identity'])).toEqual({ state: 'complete' });
    expect(chip(GONE, [])).toEqual({ state: 'complete' });
    expect(chip(GONE, [paper('unknown')])).toEqual({ state: 'complete' });
  });

  it('never says so of somebody who still works', () => {
    const kept = [paper('identity'), paper('contract'), paper('ijazah'), paper('off')];
    expect(chip(null, kept, ['off'])).toEqual({ state: 'complete' });
    expect(chip('2026-12-22', kept, ['off'])).toEqual({ state: 'complete' });
  });

  it('never says so to the person themselves', () => {
    expect(ownPapersChip(input(GONE, all, ['identity']), clock)).toEqual({ state: 'complete' });
  });

  it('is read with the number of papers, one at least', () => {
    const past = { state: 'past_keep', count: 2 };
    expect(papersChipSchema.parse(past)).toEqual(past);
    expect(papersChipSchema.safeParse({ ...past, count: 0 }).success).toBe(false);
  });
});
