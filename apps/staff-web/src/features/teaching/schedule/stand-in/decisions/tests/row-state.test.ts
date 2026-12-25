import { LEAVE_CHOICES } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import {
  HALA,
  HUDA,
  LAYAN,
  LEAVE,
  lessonId,
  MARYAM,
  OMAR,
  YUSUF,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { choicesOf, rowStates } from '@/features/teaching/schedule/stand-in/decisions';
import type { RowDrafts } from '@/features/teaching/schedule/stand-in/decisions';

const ROWS = [YUSUF, MARYAM, HALA, LAYAN];
const states = (drafts: RowDrafts = {}) => rowStates(ROWS, { drafts, timeOffId: LEAVE });
const one = (n: number, drafts: RowDrafts = {}) => {
  const state = states(drafts)[n];
  if (!state) throw new Error('no row');
  return state;
};

describe('what each lesson in a leave starts with (docs/81 §5.3)', () => {
  it('a proposal is chosen but not sent: the row says who', () => {
    expect(one(0)).toMatchObject({
      choice: 'stand_in',
      person: { name: OMAR.name },
      touched: false,
    });
    expect(one(0).decision).toEqual({
      choice: 'stand_in',
      input: { lesson: YUSUF.lesson, teacherId: OMAR.id, timeOffId: LEAVE },
    });
  });

  it('nobody fits: another time, which is not part of the save', () => {
    expect(one(2)).toMatchObject({ choice: 'move', person: null, decision: null });
  });

  it('a family that asked for a time is answered first', () => {
    expect(one(3)).toMatchObject({ choice: 'move', decision: null });
  });
});

describe('what the office chose by hand', () => {
  it('another person instead of the proposed one', () => {
    const drafts = { [lessonId(1)]: { choice: 'stand_in', person: HUDA } } as const;
    expect(one(0, drafts)).toMatchObject({ person: HUDA, touched: true });
    expect(one(0, drafts).decision?.input).toMatchObject({ teacherId: HUDA.id });
  });

  it('a name for a lesson nobody fits; without a name there is nothing to save', () => {
    const chosen = { [lessonId(3)]: { choice: 'stand_in', person: OMAR } } as const;
    expect(one(2, chosen).decision?.choice).toBe('stand_in');
    expect(one(2, { [lessonId(3)]: { choice: 'stand_in' } }).decision).toBeNull();
  });

  it('no stand-in is sent while the family waits for an answer', () => {
    const drafts = { [lessonId(4)]: { choice: 'stand_in', person: HUDA } } as const;
    expect(one(3, drafts)).toMatchObject({ choice: 'stand_in', decision: null });
  });

  it('a cancel carries the one neutral reason', () => {
    expect(one(1, { [lessonId(2)]: { choice: 'cancel' } }).decision).toEqual({
      choice: 'cancel',
      input: { lesson: MARYAM.lesson, reason: t.hr.standIn.cancelReason, timeOffId: LEAVE },
    });
  });

  it('«as usual» names the leave', () => {
    expect(one(1, { [lessonId(2)]: { choice: 'keep' } }).decision).toEqual({
      choice: 'keep',
      input: { lesson: MARYAM.lesson, timeOffId: LEAVE },
    });
  });

  it('the proposal is there again after another choice', () => {
    const drafts = { [lessonId(1)]: { choice: 'stand_in' } } as const;
    expect(one(0, drafts).person?.id).toBe(OMAR.id);
  });
});

describe('a lesson whose hour has come (docs/81 §5.8)', () => {
  const started = { ...YUSUF, started: true, proposed: null };
  const state = (drafts: RowDrafts = {}) => rowStates([started], { drafts, timeOffId: LEAVE })[0];

  it('nothing is chosen for it, so nothing is saved by itself', () => {
    expect(state()).toMatchObject({ choice: null, decision: null, touched: false });
  });

  it('only «as usual» and a cancel are left', () => {
    expect(choicesOf(started)).toEqual(['cancel', 'keep']);
    expect(choicesOf(YUSUF)).toEqual(LEAVE_CHOICES);
    expect(state({ [lessonId(1)]: { choice: 'keep' } })?.decision?.choice).toBe('keep');
    expect(state({ [lessonId(1)]: { choice: 'cancel' } })?.decision?.choice).toBe('cancel');
  });

  it.each(['stand_in', 'move'] as const)('a «%s» chosen before the hour is dropped', (choice) => {
    const drafts = { [lessonId(1)]: { choice, person: OMAR } };
    expect(state(drafts)).toMatchObject({ choice: null, decision: null });
  });
});
