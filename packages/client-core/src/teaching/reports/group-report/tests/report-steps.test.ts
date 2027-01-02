import { describe, expect, it } from 'vitest';
import type { FormPhase } from '../group-report.types';
import {
  firstStep,
  leavingSteps,
  missingSteps,
  nextMissing,
  reportSteps,
} from '../report-steps';

type Status = 'draft' | 'submitted';
const entry = (id: string, status: Status, name = `name-${id}`) => ({
  student: { id, name, code: `AB-${id}` },
  report: { status },
});
const told = (phases: Record<string, FormPhase> = {}, justSent: string[] = []) => ({
  justSent: new Set(justSent),
  phases: new Map(Object.entries(phases)),
});
const rowOf = (of: Status[], phases: Record<string, FormPhase> = {}) =>
  reportSteps(
    of.map((status, i) => entry(`s-${i + 1}`, status)),
    told(phases),
  );
const steps = (...of: Status[]) => rowOf(of);
const ids = (of: readonly { id: string }[]) => of.map((s) => s.id);
const states = (of: readonly { state: string }[]) => of.map((s) => s.state);

describe('reportSteps: one step per student of the lesson', () => {
  it('names each student and says whether the report is sent', () => {
    expect(steps('submitted', 'draft')).toEqual([
      { id: 's-1', name: 'name-s-1', sent: true, state: 'sent' },
      { id: 's-2', name: 'name-s-2', sent: false, state: 'missing' },
    ]);
  });

  it('two students of the same name carry their code, the others their name alone', () => {
    const named = ['Omar', 'Omar', 'Aya'].map((name, i) => entry(`s-${i + 1}`, 'draft', name));
    const names = reportSteps(named, told()).map((s) => s.name);
    expect(names).toEqual(['Omar (AB-s-1)', 'Omar (AB-s-2)', 'Aya']);
  });

  it('a report sent a moment ago counts before the form is read again', () => {
    const read = [entry('s-1', 'draft'), entry('s-2', 'draft')];
    const now = reportSteps(read, told({ 's-1': 'sending' }, ['s-1']));
    expect(now.map((s) => s.sent)).toEqual([true, false]);
    expect(states(now)).toEqual(['sent', 'missing']);
  });

  it('a first send on its way or refused, and a correction typed, on its way or refused', () => {
    expect(states(rowOf(['draft', 'draft'], { 's-1': 'sending', 's-2': 'failed' }))).toEqual([
      'sending',
      'failed',
    ]);
    const edits = { 's-1': 'edited', 's-2': 'resending', 's-3': 'editFailed' } as const;
    expect(states(rowOf(['submitted', 'submitted', 'submitted'], edits))).toEqual([
      'edited',
      'sending',
      'failed',
    ]);
  });

  it('refused here but received all the same: once the server says so, it is sent', () => {
    expect(states(rowOf(['submitted', 'draft'], { 's-1': 'failed' }))).toEqual(['sent', 'missing']);
  });

  it('missingSteps keeps the students without a sent report; one on its way is not missing', () => {
    expect(ids(missingSteps(steps('submitted', 'draft', 'draft')))).toEqual(['s-2', 's-3']);
    expect(ids(missingSteps(rowOf(['draft', 'draft'], { 's-1': 'sending' })))).toEqual(['s-2']);
    expect(ids(missingSteps(rowOf(['draft', 'draft'], { 's-1': 'failed' })))).toEqual([
      's-1',
      's-2',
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

  it('none once every report is sent, and never the one just sent', () => {
    expect(nextMissing(steps('submitted', 'submitted'), 's-1')).toBeUndefined();
    expect(nextMissing(steps('submitted', 'draft'), 's-2')).toBeUndefined();
  });
});

describe('leavingSteps: who would be forgotten by leaving now', () => {
  const leaving = (of: Status[], phases?: Record<string, FormPhase>) => {
    const { missing, edited } = leavingSteps(rowOf(of, phases));
    return [ids(missing), ids(edited)];
  };

  it('nobody before the first send and after the last', () => {
    expect(leaving(['draft', 'draft'])).toEqual([[], []]);
    expect(leaving(['submitted', 'submitted'])).toEqual([[], []]);
  });

  it('a report on its way counts as sent for the others, and is not missing itself', () => {
    expect(leaving(['draft', 'draft'], { 's-1': 'sending' })).toEqual([['s-2'], []]);
    expect(leaving(['submitted', 'draft'], { 's-2': 'sending' })).toEqual([[], []]);
  });

  it('a send that was refused counts from the first one on', () => {
    expect(leaving(['draft', 'draft'], { 's-1': 'failed' })).toEqual([['s-1'], []]);
  });

  it('a correction the server does not have: typed, on its way or refused', () => {
    const phases = { 's-1': 'edited', 's-2': 'resending', 's-3': 'editFailed' } as const;
    const all: Status[] = ['submitted', 'submitted', 'submitted'];
    expect(leaving(all, phases)).toEqual([[], ['s-1', 's-2', 's-3']]);
  });
});
