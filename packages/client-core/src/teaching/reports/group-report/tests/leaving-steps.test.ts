import { describe, expect, it } from 'vitest';
import type { FormPhase } from '../group-report.types';
import { leavingSteps, reportSteps } from '../report-steps';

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
const ids = (of: readonly { id: string }[]) => of.map((s) => s.id);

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

  it('words the server does not have count before any send, sent or not', () => {
    expect(leaving(['draft', 'draft'], { 's-1': 'refused' })).toEqual([['s-1'], []]);
    expect(leaving(['draft', 'draft'], { 's-2': 'unsaved' })).toEqual([['s-2'], []]);
    expect(leaving(['submitted', 'submitted'], { 's-1': 'refused' })).toEqual([[], ['s-1']]);
  });

  it('lost names whose words only the open form has; a failed send’s draft is on the server', () => {
    const all: Status[] = ['draft', 'draft', 'draft', 'submitted', 'submitted'];
    const phases = {
      's-1': 'failed',
      's-2': 'failedUnsaved',
      's-3': 'refused',
      's-4': 'edited',
    } as const;
    expect(ids(leavingSteps(rowOf(all, phases)).lost)).toEqual(['s-2', 's-3', 's-4']);
  });
});
