import { describe, expect, it } from 'vitest';
import type { FormPhase } from '../../group-report.types';
import { leavingSteps, missingSteps, reportSteps } from '../../report-steps';
import { stepLines } from '../step-lines';
import { TEXT } from './step-text.testing';

interface Row {
  /** Who is sent, by letter: «a», «b»… in order. */
  sent: string;
  of?: string;
  phases?: Record<string, FormPhase>;
  received?: { name: string; editUntil: string | null };
}
function lines({ sent, of = 'abc', phases = {}, received }: Row) {
  const entries = of.split('').map((id) => ({
    student: { id, name: id.toUpperCase(), code: id },
    report: { status: sent.includes(id) ? ('submitted' as const) : ('draft' as const) },
  }));
  const steps = reportSteps(entries, {
    justSent: new Set(),
    phases: new Map(Object.entries(phases)),
  });
  const row = {
    steps,
    missing: missingSteps(steps),
    leaving: leavingSteps(steps),
    sentCount: steps.filter((s) => s.sent).length,
    notice: received ?? null,
  };
  return stepLines(row, TEXT);
}
const A = { name: 'A', editUntil: '2026-10-04T15:30:00Z' };

describe('stepLines: the count and the line after a send', () => {
  it('counts the sent ones; no line before a send', () => {
    expect(lines({ sent: 'a' })).toMatchObject({ count: '1/3', notice: '', failed: null });
  });

  it('whose report was received, until when it can be corrected, and who is missing now', () => {
    expect(lines({ sent: 'a', received: A }).notice).toBe(
      'A received, editable until 15:30. both left B & C.',
    );
    expect(lines({ sent: 'ab', received: A }).notice).toBe(
      'A received, editable until 15:30. left C.',
    );
    expect(lines({ sent: 'a', of: 'abcd', received: A }).notice).toContain('left: B, C, D.');
  });

  it('without a time to correct it, only that it was received', () => {
    const received = { ...A, editUntil: null };
    expect(lines({ sent: 'abc', received }).notice).toBe('A received. all received');
  });

  it('never «all received» while a report is on its way or a correction is not sent', () => {
    const rows: Row[] = [
      { sent: 'ab', phases: { c: 'sending' } },
      { sent: 'abc', phases: { b: 'edited' } },
    ];
    for (const row of rows) {
      expect(lines({ ...row, received: A }).notice).toBe('A received, editable until 15:30.');
    }
  });
});

describe('stepLines: what was refused', () => {
  it('names the student, a report apart from a correction', () => {
    const phases = { a: 'editFailed', b: 'failed' } as const;
    expect(lines({ sent: 'a', phases }).failed).toBe('failed B correction failed A');
  });
});

describe('stepLines: the question on leaving', () => {
  it('by the number of the reports that are missing', () => {
    expect(lines({ sent: 'ab' }).leave).toEqual({
      title: 'title',
      body: 'waiting C',
      stay: 'write',
      leave: 'later',
    });
    expect(lines({ sent: 'a' }).leave).toMatchObject({
      title: '2 title',
      body: 'both waiting B & C',
      stay: '2 write',
    });
  });

  it('only refused sends are missing: staying goes back to what is written already', () => {
    expect(lines({ sent: 'ab', phases: { c: 'failed' } }).leave).toMatchObject({
      body: 'waiting C',
      stay: 'back to the report',
    });
    expect(lines({ sent: 'a', phases: { b: 'failed' } }).leave.stay).toBe('2 write');
  });

  it('a send refused for good: nothing says to send again, staying goes back to the text', () => {
    const row = lines({ sent: '', of: 'ab', phases: { a: 'refused' } });
    expect(row.failed).toBeNull();
    expect(row.leave).toMatchObject({ body: 'waiting A', stay: 'back to the report' });
  });

  it('a correction not sent: names its student, and staying means that form', () => {
    expect(lines({ sent: 'abc', phases: { b: 'edited' } }).leave).toEqual({
      title: 'correction',
      body: 'not corrected B',
      stay: 'back',
      leave: 'later',
    });
    expect(lines({ sent: 'ab', phases: { b: 'edited' } }).leave).toMatchObject({
      title: 'title',
      body: 'waiting C not corrected B',
      stay: 'back',
    });
  });
});
