import { emptyNoteOf } from '@/calendar/views/empty-note';

test('an empty period says its note', () => {
  expect(emptyNoteOf(true, { emptyNote: 'none' })).toBe('none');
});

test('a period with lessons, or with no note given, says nothing', () => {
  expect(emptyNoteOf(false, { emptyNote: 'none' })).toBeNull();
  expect(emptyNoteOf(true, {})).toBeNull();
});

test('the last period kept while the next loads is not told empty (no false «no lessons»)', () => {
  expect(emptyNoteOf(true, { emptyNote: 'none', updating: true })).toBeNull();
  expect(emptyNoteOf(true, { emptyNote: 'none', updating: false })).toBe('none');
});
