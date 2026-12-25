import { t } from '@ab/mobile-kit';
import {
  decisionOf,
  firstDraft,
  nextLesson,
  offeredChoices,
  openDraft,
} from '@/teaching/stand-in/decision';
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
const asked = firstLesson().asked('2027-01-19T16:00:00.000Z').build();
const started = firstLesson().started().build();
const ask = (draft: Partial<ReturnType<typeof firstDraft>>, of = row) =>
  decisionOf({ row: of, timeOffId, draft: { ...firstDraft(of), ...draft } });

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

test('a family that waits for an answer: another time first, and no stand-in', () => {
  expect(firstDraft(asked).choice).toBe('move');
  expect(ask({ choice: 'stand_in' }, asked)).toBeNull();
  expect(offeredChoices(asked)).toEqual(['stand_in', 'move', 'cancel', 'keep']);
  expect(ask({ choice: 'cancel' }, asked)).toMatchObject({ choice: 'cancel' });
});

test('once its hour has come: «as usual» or a cancel, and neither is chosen for the person', () => {
  expect(offeredChoices(started)).toEqual(['cancel', 'keep']);
  expect(firstDraft(started).choice).toBeNull();
  expect(ask({}, started)).toBeNull();
  expect(ask({ choice: 'move', startsAt: lesson.starts_at }, started)).toBeNull();
  expect(ask({ choice: 'keep' }, started)).toMatchObject({ choice: 'keep' });
});

test('a choice that closed while the lesson was open is held no more, an open one stays', () => {
  const draft = firstDraft(row);
  expect(openDraft(row, draft)).toEqual(draft);
  expect(openDraft(asked, draft).choice).toBe('move');
  expect(openDraft(started, draft).choice).toBeNull();
  expect(openDraft(started, { ...draft, choice: 'cancel' }).choice).toBe('cancel');
  expect(openDraft(started, { ...draft, choice: null }).choice).toBeNull();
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
