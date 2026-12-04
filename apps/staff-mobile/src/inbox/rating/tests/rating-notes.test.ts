import { ratingNotes, ratingOutcome } from '@/inbox/rating/rating-words';

const sent = { text: 'sent', error: false };
const refused = { text: 'refused', error: true };

test('no attempt shows neither a sent nor a refused line', () => {
  expect(ratingOutcome(null)).toEqual({ sent: null, failed: null });
});

test('a sent row shows its text as sent, a refused row as failed', () => {
  expect(ratingOutcome(sent)).toEqual({ sent: 'sent', failed: null });
  expect(ratingOutcome(refused)).toEqual({ sent: null, failed: 'refused' });
});

test('the not-approved note needs a loaded list without the template', () => {
  expect(ratingNotes(true, false, null).notApproved).toBe(true);
  expect(ratingNotes(false, false, null).notApproved).toBe(false);
  expect(ratingNotes(true, true, null).notApproved).toBe(false);
});

test('the hint shows only while approved and not yet asked', () => {
  expect(ratingNotes(true, true, null).hint).toBe(true);
  expect(ratingNotes(true, true, sent).hint).toBe(false);
  expect(ratingNotes(true, false, null).hint).toBe(false);
  expect(ratingNotes(true, true, refused)).toEqual({
    notApproved: false,
    hint: false,
    sent: null,
    failed: 'refused',
  });
});
