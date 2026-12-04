import { t } from '@ab/mobile-kit';
import { upcoming } from '@/edit-time/testing/fixtures';
import { correctNotes } from './edit-time-notes';

const state = { picked: null, durationMin: 45, reason: 'late start', notify: false };
const always = [t.editTime.heldNote, t.editTime.pdfRefresh];

test('a same-length correction with a reason only notes the held status and the pdf', () => {
  expect(correctNotes(upcoming, state, false)).toEqual(always);
});

test('a new length warns about the payout unless the payout is locked', () => {
  const longer = { ...state, durationMin: 60 };
  expect(correctNotes(upcoming, longer, false)).toEqual([
    t.editTime.heldNote,
    t.editTime.payoutWarn,
    t.editTime.pdfRefresh,
  ]);
  expect(correctNotes(upcoming, longer, true)).toEqual(always);
});

test('a blank reason adds the reason error last', () => {
  expect(correctNotes(upcoming, { ...state, reason: '  ' }, false)).toEqual([
    ...always,
    t.editTime.error.reason_required,
  ]);
});
