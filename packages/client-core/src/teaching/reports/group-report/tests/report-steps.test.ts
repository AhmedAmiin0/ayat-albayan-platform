import { describe, expect, it } from 'vitest';
import { firstStep, missingSteps, nextMissing, reportSteps } from '../report-steps';

const entry = (id: string, status: 'draft' | 'submitted') => ({
  student: { id, name: `name-${id}` },
  report: { status },
});
const steps = (...of: ('draft' | 'submitted')[]) =>
  reportSteps(
    of.map((status, i) => entry(`s-${i + 1}`, status)),
    new Set(),
  );

describe('reportSteps: one step per student of the lesson', () => {
  it('names each student and says whether the report is sent', () => {
    expect(steps('submitted', 'draft')).toEqual([
      { id: 's-1', name: 'name-s-1', sent: true },
      { id: 's-2', name: 'name-s-2', sent: false },
    ]);
  });

  it('a report sent a moment ago counts before the form is read again', () => {
    const read = [entry('s-1', 'draft'), entry('s-2', 'draft')];
    expect(reportSteps(read, new Set(['s-1'])).map((s) => s.sent)).toEqual([true, false]);
  });

  it('missingSteps keeps only the students still without a sent report', () => {
    expect(missingSteps(steps('submitted', 'draft', 'draft')).map((s) => s.id)).toEqual([
      's-2',
      's-3',
    ]);
  });
});

describe('firstStep: whose form opens', () => {
  it('the student who was pressed, sent or not', () => {
    expect(firstStep(steps('submitted', 'draft'), 's-1')?.id).toBe('s-1');
  });

  it('else the first one without a sent report', () => {
    expect(firstStep(steps('submitted', 'draft'), undefined)?.id).toBe('s-2');
    expect(firstStep(steps('submitted', 'draft'), 'not-in-this-lesson')?.id).toBe('s-2');
  });

  it('with every report sent, the first student; with nobody, none', () => {
    expect(firstStep(steps('submitted', 'submitted'), undefined)?.id).toBe('s-1');
    expect(firstStep([], undefined)).toBeUndefined();
  });
});

describe('nextMissing: who comes after a send', () => {
  it('the next missing one down the row', () => {
    expect(nextMissing(steps('submitted', 'submitted', 'draft'), 's-1')?.id).toBe('s-3');
  });

  it('from the top again when the last was sent first', () => {
    expect(nextMissing(steps('draft', 'draft', 'submitted'), 's-3')?.id).toBe('s-1');
  });

  it('none once every report is sent', () => {
    expect(nextMissing(steps('submitted', 'submitted'), 's-1')).toBeUndefined();
  });
});
