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
import { rowStates } from '@/features/teaching/schedule/stand-in/decisions';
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
