import { ApiError } from '@ab/client-core';
import { STAND_IN_ERRORS } from '@ab/schedule';
import { t } from '@ab/mobile-kit';
import { decisionFailure } from '@/teaching/stand-in/decision-failure';

const VIEWER = { tz: 'Asia/Riyadh', cycle: '24' } as const;
const why = (error: unknown) => decisionFailure(error, VIEWER);
const refused = (code: string, status = 409) => why(new ApiError(status, { code }));

test.each([...STAND_IN_ERRORS])('409 %s is said in its own words', (code) => {
  expect(refused(code)).toEqual({ kind: 'error', text: t.hr.standIn.errors[code] });
});

test('a lesson write the server refuses keeps the words of the move sheet', () => {
  expect(refused('invalid_transition')).toEqual({
    kind: 'error',
    text: t.lessons.error.invalid_transition,
  });
});

test('the hour changed since the page was read: it says to look at it again', () => {
  expect(refused('stale_time')).toEqual({ kind: 'error', text: t.hr.phone.lessons.staleTime });
});

test('an hour taken since: one line for each clash', () => {
  const conflicts = [{ kind: 'teacher_busy', startsAt: '2027-01-18T14:00:00.000Z' }];
  const failure = why(new ApiError(409, { code: 'conflict', conflicts }));
  expect(failure).toEqual({ kind: 'conflict', lines: [expect.stringContaining('18 يناير')] });
});

test('without an answer nobody claims it failed: the list tells', () => {
  expect(why(new TypeError('Network request failed'))).toEqual({
    kind: 'error',
    text: t.hr.phone.lessons.offline,
  });
});

test.each([502, 503, 504])('a %s of the gateway is no answer either', (status) => {
  const text = t.hr.phone.lessons.offline;
  expect(refused('', status)).toEqual({ kind: 'error', text });
});

test('anything else asks for another try', () => {
  expect(refused('nobody_knows', 500)).toEqual({ kind: 'error', text: t.common.error });
});
