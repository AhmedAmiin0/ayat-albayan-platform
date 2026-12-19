import { TEACHER_CHANNELS_KEY, t } from '@ab/mobile-kit';
import { aRingState } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { screen, waitFor } from '@testing-library/react-native';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { RoomRing } from '@/classroom/RoomRing';

const mockApi = mockCall();
mockApi.onRead(() => new Promise(() => undefined));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const STUDENT = 'b1111111-1111-4111-8111-111111111111';
const row = { student_id: STUDENT, student_name: 'يوسف', student_code: 'AB-0001' };
const spoken = (name: string) =>
  `${t.lessonCall.button.toStudent}${t.common.listSeparator}${name}`;

const draw = (target: { kind: 'lesson' | 'meeting'; id: string }, studentId: string | null) => {
  const client = createTestQueryClient();
  client.setQueryData(TEACHER_CHANNELS_KEY, [{ ...row, last_message: null, unread: 0 }]);
  return renderWithQuery(<RoomRing target={target} studentId={studentId} />, client);
};

beforeEach(() => {
  mockApi.clear();
  mockApi.answer('GET', `/lessons/${LESSON}/ring?student=${STUDENT}`, aRingState().build());
});

test("inside a lesson's room: the room's student, named from the teacher's chats", async () => {
  await draw({ kind: 'lesson', id: LESSON }, STUDENT);
  expect(await screen.findByRole('button', { name: spoken('يوسف') })).toBeTruthy();
});

test('a student with no chat row is «the student»', async () => {
  const other = 'b2222222-2222-4222-8222-222222222222';
  mockApi.answer('GET', `/lessons/${LESSON}/ring?student=${other}`, aRingState().build());
  await draw({ kind: 'lesson', id: LESSON }, other);
  const name = spoken(t.lessonCall.mobile.theStudent);
  expect(await screen.findByRole('button', { name })).toBeTruthy();
});

test('a meeting, or a room opened with no student, rings nobody', async () => {
  await draw({ kind: 'meeting', id: LESSON }, STUDENT);
  await draw({ kind: 'lesson', id: LESSON }, null);
  await waitFor(() => expect(screen.queryByRole('button')).toBeNull());
  expect(mockApi.reads().some((r) => r.path.includes('/ring'))).toBe(false);
});
