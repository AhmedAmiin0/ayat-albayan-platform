import { describe, expect, it } from 'vitest';
import { missingKinds, papersChip } from '../papers-chip';
import type { HeldPaper, PaperKindRule, PaperOwner } from '../papers-chip.types';

const clock = { now: new Date('2026-12-22T09:00:00Z'), tz: 'Asia/Riyadh' };
const kind = (id: string, patch: Partial<PaperKindRule> = {}): PaperKindRule => ({
  id,
  name: id,
  audience: 'everyone',
  required: true,
  remind_days: [60, 30],
  active: true,
  ...patch,
});
const paper = (kind_id: string, valid_until: string | null = null): HeldPaper => ({
  kind_id,
  valid_until,
});
const office: PaperOwner = { is_teacher: false, is_abroad: false };
const teacher: PaperOwner = { ...office, is_teacher: true };
const abroad: PaperOwner = { ...office, is_abroad: true };

const chip = (kinds: PaperKindRule[], papers: HeldPaper[], owner = office) =>
  papersChip({ kinds, papers, owner }, clock);

describe('missingKinds: the required kinds a person has no paper of', () => {
  const kinds = [
    kind('contract'),
    kind('ijazah', { audience: 'teachers' }),
    kind('residence', { audience: 'abroad' }),
    kind('health', { required: false }),
    kind('old', { active: false }),
  ];
  const missing = (owner: PaperOwner, papers: HeldPaper[] = []) =>
    missingKinds({ kinds, papers, owner }).map((k) => k.id);

  it('asks each person only for the kinds meant for them', () => {
    expect(missing(office)).toEqual(['contract']);
    expect(missing(teacher)).toEqual(['contract', 'ijazah']);
    expect(missing(abroad)).toEqual(['contract', 'residence']);
  });

  it('a paper that ended is there: it is ended, not missing', () => {
    expect(missing(teacher, [paper('contract', '2020-01-01')])).toEqual(['ijazah']);
  });
});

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
    expect(chip(kinds, papers)).toEqual({ state: 'ending', kind: 'contract', days_left: 12 });
    const both = [paper('identity', '2026-12-29'), paper('contract', '2027-01-03')];
    expect(chip(kinds, both)).toEqual({ state: 'ending', kind: 'identity', days_left: 7 });
  });

  it('an optional paper that ends is told too', () => {
    const kinds = [kind('residence', { required: false })];
    expect(chip(kinds, [paper('residence', '2027-01-11')])).toEqual({
      state: 'ending',
      kind: 'residence',
      days_left: 20,
    });
  });

  it('an ended paper comes before one that is ending', () => {
    const kinds = [kind('contract'), kind('identity')];
    const papers = [paper('contract', '2027-01-03'), paper('identity', '2026-12-21')];
    expect(chip(kinds, papers)).toEqual({ state: 'ended', kind: 'identity' });
  });

  it('judges a kind by its longest running paper', () => {
    const kinds = [kind('ijazah')];
    const ended = paper('ijazah', '2026-01-01');
    expect(chip(kinds, [ended, paper('ijazah')])).toEqual({ state: 'complete' });
    expect(chip(kinds, [paper('ijazah'), ended])).toEqual({ state: 'complete' });
    expect(chip(kinds, [paper('ijazah', '2030-01-01'), ended])).toEqual({ state: 'complete' });
    expect(chip(kinds, [ended, paper('ijazah', '2027-01-03')])).toMatchObject({ days_left: 12 });
  });

  it('says nothing about an optional paper nobody added', () => {
    const kinds = [kind('health', { required: false }), kind('contract')];
    expect(chip(kinds, [paper('contract', '2026-12-21')])).toEqual({
      state: 'ended',
      kind: 'contract',
    });
  });

  it('says nothing about a kind that is switched off', () => {
    const kinds = [kind('old', { active: false })];
    expect(chip(kinds, [paper('old', '2026-01-01')])).toEqual({ state: 'complete' });
  });
});
