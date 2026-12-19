import { ApiError } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { freshQueryClient, renderWithQuery } from '../../../../testing/query';
import { LessonRing } from '../LessonRing';
import { aRingState } from '../../../../testing/ring-state.builder';

const mockApi = mockCall();
jest.mock('../../../../lib/http/api', () => ({
  ...jest.requireActual('../../../../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const STUDENT = 'b1111111-1111-4111-8111-111111111111';
const B = t.lessonCall.button;
const staffState = `/lessons/${LESSON}/ring?student=${STUDENT}`;
const familyState = `/portal/students/${STUDENT}/lessons/${LESSON}/ring`;
const started = { ring_id: LESSON, rings_left: 1, ends_at: '2026-12-18T14:10:30.000Z' };

const drawStaff = () =>
  renderWithQuery(
    <LessonRing side="staff" lessonId={LESSON} studentId={STUDENT} name="يوسف" />,
    freshQueryClient(),
  );

afterEach(() => mockApi.reset());

test('the teacher rings a student who is not in the room, by lesson and student', async () => {
  mockApi.answer('GET', staffState, aRingState().build());
  mockApi.answer('POST', `/lessons/${LESSON}/ring`, started);
  await drawStaff();
  await fireEvent.press(await screen.findByText(B.toStudent));
  const ring = mockApi.writes()[0];
  expect(ring).toMatchObject({ method: 'POST', path: `/lessons/${LESSON}/ring` });
  expect(ring?.body).toEqual({ studentId: STUDENT });
  await waitFor(() => expect(mockApi.reads().length).toBeGreaterThan(1));
});

test('no button for a student already in the room', async () => {
  mockApi.answer('GET', staffState, aRingState().refused('already_in_room').build());
  await drawStaff();
  await waitFor(() => expect(mockApi.reads()).toHaveLength(1));
  expect(screen.queryByRole('button')).toBeNull();
});

test('the family rings the teacher on the student path; a decline names the teacher', async () => {
  mockApi.answer('GET', familyState, aRingState().lastRing('declined').build());
  mockApi.answer('POST', familyState, started);
  await renderWithQuery(
    <LessonRing side="family" lessonId={LESSON} studentId={STUDENT} name="أحمد" />,
    freshQueryClient(),
  );
  expect(await screen.findByText(B.declined.replace('{name}', 'أحمد'))).toBeTruthy();
  await fireEvent.press(screen.getByText(B.toTeacher));
  expect(mockApi.writes()[0]).toMatchObject({ method: 'POST', path: familyState });
});

test('a 409 daily_limit says so and reads the state again', async () => {
  mockApi.answer('GET', staffState, aRingState().build());
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'daily_limit' })));
  await drawStaff();
  await fireEvent.press(await screen.findByText(B.toStudent));
  expect(await screen.findByText(t.lessonCall.refusal.daily_limit)).toBeTruthy();
  await waitFor(() => expect(mockApi.reads().length).toBeGreaterThan(1));
});

test('an answer it does not know says the plain error', async () => {
  mockApi.answer('GET', staffState, aRingState().build());
  mockApi.onWrite(() => Promise.reject(new ApiError(500, null)));
  await drawStaff();
  await fireEvent.press(await screen.findByText(B.toStudent));
  expect(await screen.findByText(t.common.error)).toBeTruthy();
});
