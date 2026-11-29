import { describe, expect, it } from 'vitest';
import {
  payoutFlag,
  timeEditEffects,
} from '@/modules/teaching/lessons/time-edit/time-edit.effects';

const changes = (startChanged: boolean, durationChanged = false, notifyOn = true) => ({
  startChanged,
  durationChanged,
  notifyOn,
});

describe('timeEditEffects — move', () => {
  it('a new start retimes the open lesson and tells the guardian', () => {
    expect(timeEditEffects('move', changes(true))).toEqual({
      retimeOpen: true,
      refreshPdf: false,
      notify: true,
      ignoredConflicts: [],
    });
  });

  it('notify off: retimed, nobody told', () => {
    expect(timeEditEffects('move', changes(true, false, false)).notify).toBe(false);
  });

  it('same start (length only): nothing retimed, nobody told', () => {
    const effects = timeEditEffects('move', changes(false, true));
    expect([effects.retimeOpen, effects.notify, effects.refreshPdf]).toEqual([false, false, false]);
  });
});

describe('timeEditEffects — correct', () => {
  it.each([
    [true, false],
    [false, true],
  ])('start changed %s, length changed %s: the PDF is refreshed', (start, length) => {
    expect(timeEditEffects('correct', changes(start, length))).toEqual({
      retimeOpen: false,
      refreshPdf: true,
      notify: false,
      ignoredConflicts: ['outside_availability', 'time_off'],
    });
  });

  it('nothing changed: no PDF refresh, never a notice', () => {
    const effects = timeEditEffects('correct', changes(false, false, true));
    expect([effects.refreshPdf, effects.notify]).toEqual([false, false]);
  });
});

describe('payoutFlag', () => {
  it('a correction in a draft month leaves the draft stale', () => {
    expect(payoutFlag('correct', 'draft')).toBe('draft_stale');
  });

  it.each([
    ['move', 'draft'],
    ['correct', null],
    ['move', null],
  ] as const)('%s with payout %s: none', (mode, status) => {
    expect(payoutFlag(mode, status)).toBe('none');
  });
});
