import { describe, expect, it } from 'vitest';
import { HELD, SCHEDULED } from '@/features/teaching/schedule/edit-time/edit-time-fixture';
import {
  draftBody,
  editIssues,
  startDraft,
} from '@/features/teaching/schedule/edit-time/EditTimeForm/edit-draft';

const held = { lesson: HELD, mode: 'correct' as const };
const move = { lesson: SCHEDULED, mode: 'move' as const };

describe('edit-draft (R-SCH-11)', () => {
  it('starts on the lesson as stored, on the teacher clock, notifying', () => {
    expect(startDraft(SCHEDULED)).toEqual({
      date: '2026-10-04',
      time: '17:00',
      durationMin: 45,
      reason: '',
      notify: true,
      override: '',
    });
  });

  it('a correction needs a reason; a blank one is refused under the reason field', () => {
    const blank = { ...startDraft(HELD), reason: '   ' };
    expect(editIssues('correct')(blank)).toEqual([
      { path: 'reason', message: 'reason_required', code: 'custom' },
    ]);
    expect(editIssues('correct')({ ...blank, reason: 'late start' })).toEqual([]);
  });

  it('a move needs no reason', () => {
    expect(editIssues('move')(startDraft(SCHEDULED))).toEqual([]);
  });

  it('makes the PATCH body with the override only when booking over a clash', () => {
    const draft = { ...startDraft(SCHEDULED), time: '18:00', override: 'family asked' };
    expect(draftBody(move, draft)).toEqual({
      expectedStartsAt: '2026-10-04T14:00:00.000Z',
      expectedEndsAt: '2026-10-04T14:45:00.000Z',
      startsAt: '2026-10-04T15:00:00.000Z',
      durationMin: 45,
      notify: true,
      override: { reason: 'family asked' },
    });
    expect(draftBody(held, startDraft(HELD))).not.toHaveProperty('override');
  });

  it('makes no body for a length the API does not take', () => {
    expect(draftBody(move, { ...startDraft(SCHEDULED), durationMin: 40 })).toBeNull();
  });
});
