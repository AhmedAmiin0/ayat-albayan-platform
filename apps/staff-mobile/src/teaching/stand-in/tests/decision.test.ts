import { t } from '@ab/mobile-kit';
import { decisionOf, firstDraft, nextLesson } from '@/teaching/stand-in/decision';
import {
  FIRST,
  firstLesson,
  HUDA,
  LEAVE_ID,
  SECOND,
  secondLesson,
} from '@/teaching/stand-in/testing/leave.fixture';

const row = firstLesson().build();
const { lesson } = row;
const timeOffId = LEAVE_ID;
const ask = (draft: Partial<ReturnType<typeof firstDraft>>) =>
  decisionOf({ lesson, timeOffId, draft: { ...firstDraft(row), ...draft } });

test('the proposal is chosen at first; with nobody, another time is', () => {
  expect(firstDraft(row)).toEqual({ choice: 'stand_in', teacherId: HUDA, startsAt: null });
  expect(firstDraft(firstLesson().nobodyFits().build())).toEqual({
    choice: 'move',
    teacherId: null,
    startsAt: null,
  });
});

test('each choice becomes what its write needs', () => {
  const startsAt = '2027-01-22T14:00:00.000Z';
  expect(ask({})).toEqual({ choice: 'stand_in', input: { lesson, teacherId: HUDA, timeOffId } });
  expect(ask({ choice: 'move', startsAt })).toEqual({
    choice: 'move',
    input: { lesson, startsAt, timeOffId },
  });
  expect(ask({ choice: 'cancel' })).toEqual({
    choice: 'cancel',
    input: { lesson, reason: t.hr.standIn.cancelReason, timeOffId },
  });
  expect(ask({ choice: 'keep' })).toEqual({
    choice: 'keep',
    input: { lesson, timeOffId },
  });
});

test('nothing to save before a teacher or a time is chosen', () => {
  expect(ask({ teacherId: null })).toBeNull();
  expect(ask({ choice: 'move' })).toBeNull();
});

test('the next lesson, round to the ones passed over; none when it is the only one', () => {
  const rows = [row, secondLesson().build()];
  expect(nextLesson(rows)).toBe(FIRST);
  expect(nextLesson(rows, FIRST)).toBe(SECOND);
  expect(nextLesson(rows, SECOND)).toBe(FIRST);
  expect(nextLesson([row], FIRST)).toBeNull();
  expect(nextLesson(rows, 'gone')).toBe(FIRST);
  expect(nextLesson([], FIRST)).toBeNull();
});
