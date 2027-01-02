import { describe, expect, it } from 'vitest';
import type { HeldPaper } from '../../paper-state';
import { kind } from '../../tests/kind.fixture';
import { missingKinds } from '../papers-chip';
import type { PaperOwner } from '../papers-chip.types';
import { abroad, clock, office, paper, teacher, waiting } from './papers-chip.fixture';

describe('missingKinds: the required kinds a person has no paper of', () => {
  const kinds = [
    kind('contract'),
    kind('ijazah', { audience: 'teachers' }),
    kind('residence', { audience: 'abroad' }),
    kind('health', { required: false }),
    kind('old', { active: false }),
  ];
  const missing = (owner: PaperOwner, papers: HeldPaper[] = []) =>
    missingKinds({ kinds, papers, owner, contracts: [] }, clock).map((k) => k.id);

  it('asks each person only for the kinds meant for them', () => {
    expect(missing(office)).toEqual(['contract']);
    expect(missing(teacher)).toEqual(['contract', 'ijazah']);
    expect(missing(abroad)).toEqual(['contract', 'residence']);
  });

  it('a paper that ended is there: it is ended, not missing', () => {
    expect(missing(teacher, [paper('contract', '2020-01-01')])).toEqual(['ijazah']);
  });

  it('a paper that waits for the office completes nothing', () => {
    expect(missing(teacher, [waiting('contract'), paper('ijazah')])).toEqual(['contract']);
  });

  it('asks nothing more of somebody who has left, from the day after the last one', () => {
    expect(missing({ ...teacher, ended_on: '2026-12-21' })).toEqual([]);
    expect(missing({ ...office, ended_on: '2026-12-22' })).toEqual(['contract']);
  });

  it('counts nothing as missing while nobody said whether the person lives abroad', () => {
    expect(missing({ ...office, lives_abroad: null })).toEqual(['contract']);
  });
});
