import { describe, expect, it } from 'vitest';
import type { HeldPaper } from '../../paper-state';
import { kind } from '../../tests/kind.fixture';
import { papersChip } from '../papers-chip';
import { papersChipSchema } from '../papers-chip.schemas';
import type { PaperKindRule } from '../papers-chip.types';
import { clock, named, office, paper, waiting } from './papers-chip.fixture';

const chip = (kinds: PaperKindRule[], papers: HeldPaper[], owner = office) =>
  papersChip({ kinds, papers, owner, contracts: [], replaced: [] }, clock);

describe('papersChip: one line for all papers of a person', () => {
  it('is complete with every required paper running', () => {
    expect(chip([kind('contract')], [paper('contract')])).toEqual({ state: 'complete' });
    expect(chip([], [])).toEqual({ state: 'complete' });
  });

  it('counts the missing ones, before anything about dates', () => {
    const kinds = [kind('contract'), kind('identity'), kind('health')];
    expect(chip(kinds, [paper('health', '2026-12-01')])).toEqual({ state: 'missing', count: 2 });
  });

  it('names the paper that ends first, within its own reminder days', () => {
    const kinds = [kind('contract'), kind('identity', { remind_days: [7] })];
    const papers = [paper('identity', '2026-12-30'), paper('contract', '2027-01-03')];
    expect(chip(kinds, papers)).toEqual({
      state: 'ending',
      kind: named('contract'),
      days_left: 12,
    });
    const both = [paper('identity', '2026-12-29'), paper('contract', '2027-01-03')];
    expect(chip(kinds, both)).toEqual({ state: 'ending', kind: named('identity'), days_left: 7 });
  });

  it('an optional paper that ends is told too', () => {
    const kinds = [kind('residence', { required: false })];
    expect(chip(kinds, [paper('residence', '2027-01-11')])).toEqual({
      state: 'ending',
      kind: named('residence'),
      days_left: 20,
    });
  });

  it('an ended paper comes before one that is ending', () => {
    const kinds = [kind('contract'), kind('identity')];
    const papers = [paper('contract', '2027-01-03'), paper('identity', '2026-12-21')];
    expect(chip(kinds, papers)).toEqual({ state: 'ended', kind: named('identity') });
  });

  it('an id for life plus a passport that ends: the passport is named, as in the reminder', () => {
    const kinds = [kind('identity')];
    const forLife = paper('identity');
    const ending = paper('identity', '2027-01-03');
    const named12 = { state: 'ending', kind: named('identity'), days_left: 12 };
    expect(chip(kinds, [forLife, ending])).toEqual(named12);
    expect(chip(kinds, [ending, forLife])).toEqual(named12);
    const ended = paper('identity', '2026-12-21');
    expect(chip(kinds, [forLife, ended])).toEqual({ state: 'ended', kind: named('identity') });
    expect(chip(kinds, [forLife, ended, ending])).toEqual(named12);
  });

  it('an open contract after one that ended: nothing ends', () => {
    const ofContract = (id: string) => ({ ...paper('contract'), contract_id: id });
    const contracts = [
      { id: 'c1', until_day: '2026-06-30' },
      { id: 'c2', until_day: null },
    ];
    const papers = [ofContract('c1'), ofContract('c2')];
    const input = { kinds: [kind('contract')], papers, contracts, owner: office, replaced: [] };
    expect(papersChip(input, clock)).toEqual({ state: 'complete' });
  });

  it('judges a kind by the last day that comes latest', () => {
    const kinds = [kind('ijazah')];
    const ended = paper('ijazah', '2026-01-01');
    expect(chip(kinds, [paper('ijazah', '2030-01-01'), ended])).toEqual({ state: 'complete' });
    expect(chip(kinds, [ended, paper('ijazah', '2027-01-03')])).toMatchObject({ days_left: 12 });
  });

  it('says nothing about an optional paper nobody added', () => {
    const kinds = [kind('health', { required: false }), kind('contract')];
    expect(chip(kinds, [paper('contract', '2026-12-21')])).toEqual({
      state: 'ended',
      kind: named('contract'),
    });
  });

  it('says nothing about a kind that is switched off', () => {
    const kinds = [kind('old', { active: false })];
    expect(chip(kinds, [paper('old', '2026-01-01')])).toEqual({ state: 'complete' });
  });

  it('ends a contract paper with its contract', () => {
    const papers = [{ ...paper('contract'), contract_id: 'c1' }];
    const contracts = [{ id: 'c1', until_day: '2027-01-03' }];
    const input = { kinds: [kind('contract')], papers, contracts, owner: office, replaced: [] };
    expect(papersChip(input, clock)).toEqual({
      state: 'ending',
      kind: named('contract'),
      days_left: 12,
    });
  });

  it('says nothing about the last day of a paper that waits', () => {
    const kinds = [kind('identity', { required: false })];
    const sent = { ...waiting('identity'), valid_until: '2026-12-01' };
    expect(chip(kinds, [sent])).toEqual({ state: 'complete' });
    const both = [sent, paper('identity', '2026-12-29')];
    expect(chip(kinds, both)).toMatchObject({ state: 'ending', days_left: 7 });
  });

  it('is complete for somebody who has left, whatever ended', () => {
    const left = { ...office, ended_on: '2026-12-21' };
    expect(
      chip([kind('contract'), kind('identity')], [paper('contract', '2026-01-01')], left),
    ).toEqual({ state: 'complete' });
  });
});

describe('papersChipSchema', () => {
  it('reads each state with what it names, and no other', () => {
    const chips = [
      { state: 'missing', count: 2 },
      { state: 'ended', kind: named('identity') },
      { state: 'ending', kind: named('identity'), days_left: 12 },
      { state: 'ending', kind: named('identity'), days_left: 0 },
      { state: 'complete' },
    ];
    expect(chips.map((value) => papersChipSchema.parse(value))).toEqual(chips);
    const past = { state: 'ending', kind: named('identity'), days_left: -1 };
    expect(papersChipSchema.safeParse(past).success).toBe(false);
  });
});
