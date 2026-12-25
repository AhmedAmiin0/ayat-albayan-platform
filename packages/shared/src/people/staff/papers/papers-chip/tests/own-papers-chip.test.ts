import { describe, expect, it } from 'vitest';
import type { HeldPaper } from '../../paper-state';
import { kind } from '../../tests/kind.fixture';
import { ownPapersChip, papersChip } from '../papers-chip';
import { clock, named, office, paper } from './papers-chip.fixture';

const contract = kind('contract', { key: 'contract' });
const kinds = [contract, kind('identity', { key: 'identity' }), kind('added')];
const input = (papers: HeldPaper[]) => ({
  ...{ kinds, papers, owner: office, contracts: [], replaced: [] },
});
const own = (papers: HeldPaper[]) => ownPapersChip(input(papers), clock);
const sent = [paper('identity'), paper('added')];

describe('ownPapersChip: the line a person reads of the own papers', () => {
  it('counts only what the person can send; the office counts the contract too', () => {
    expect(own([])).toEqual({ state: 'missing', count: 2 });
    expect(papersChip(input([]), clock)).toEqual({ state: 'missing', count: 3 });
    expect(own(sent)).toEqual({ state: 'complete' });
    expect(papersChip(input(sent), clock)).toEqual({ state: 'missing', count: 1 });
  });

  it('still says that the contract ends, or that it ended', () => {
    expect(own([...sent, paper('contract', '2027-01-03')])).toEqual({
      ...{ state: 'ending', kind: named('contract'), days_left: 12 },
    });
    expect(own([...sent, paper('contract', '2026-12-21')])).toEqual({
      ...{ state: 'ended', kind: named('contract') },
    });
  });
});
