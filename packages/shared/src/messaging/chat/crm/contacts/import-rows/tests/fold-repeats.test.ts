import { describe, expect, it } from 'vitest';
import { foldRepeats } from '../fold-repeats';
import type { CrmImportDraft } from '../import-rows.types';

const ROWS = 1000;
const phoneOf = (n: number): string => `+9665000${String(n).padStart(5, '0')}`;

/** A file's rows that count how often the folding looks at a phone. */
function countedDrafts(people: number): { drafts: CrmImportDraft[]; reads: () => number } {
  let reads = 0;
  const drafts = Array.from({ length: ROWS }, (_, i) => ({
    row_no: i + 1,
    get phone() {
      reads += 1;
      return phoneOf(i % people);
    },
    name: null,
    handles: [],
    tag_names: [],
    values: {},
    note: null,
  }));
  return { drafts, reads: () => reads };
}

describe('foldRepeats: a big file folds in one pass', () => {
  it.each([
    ['every row is another person', ROWS],
    ['ten rows for each person', ROWS / 10],
    ['one person in the whole file', 1],
  ])('looks at each row a few times only: %s', (_, people) => {
    const { drafts, reads } = countedDrafts(people);
    const folded = foldRepeats(drafts);
    expect([folded.drafts.length, folded.repeated.length]).toEqual([people, ROWS - people]);
    expect(reads()).toBeLessThanOrEqual(ROWS * 10);
  });
});
