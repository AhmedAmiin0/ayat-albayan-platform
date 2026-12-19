import { ApiError, currentServerNow } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { aRingState, freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ChatRing } from '@/chat/ChatRing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const STUDENT = '11111111-1111-4111-8111-111111111111';
const LESSON = '22222222-2222-4222-8222-222222222222';
const WINDOW = `/portal/students/${STUDENT}/channel/lesson-window`;
const RING = `/portal/students/${STUDENT}/lessons/${LESSON}/ring`;
const at = (min: number) => new Date(currentServerNow().getTime() + min * 60_000).toISOString();
const windowOf = (state: 'early' | 'open') => ({
  next: {
    ...{ lesson_id: LESSON, starts_at: at(-5), ends_at: at(25) },
    ...{ opens_at: at(-20), closes_at: at(25), state },
  },
  server_now: at(0),
});
const spoken = `${t.lessonCall.button.toTeacher}${t.common.listSeparator}${t.lessonCall.mobile.theTeacher}`;
const draw = () => renderWithQuery(<ChatRing studentId={STUDENT} />, freshQueryClient());

beforeEach(() => mockApi.answer('GET', RING, aRingState().build()));
afterEach(() => mockApi.reset());

test("the chat's call: inside the window, ring the teacher of the window's lesson", async () => {
  mockApi.answer('GET', WINDOW, windowOf('open'));
  mockApi.answer('POST', RING, { ring_id: LESSON, rings_left: 1, ends_at: at(1) });
  await draw();
  await fireEvent.press(await screen.findByRole('button', { name: spoken }));
  expect(mockApi.writes()).toEqual([expect.objectContaining({ method: 'POST', path: RING })]);
});

test('before the window opens: no ring, and the ring state is not read', async () => {
  mockApi.answer('GET', WINDOW, windowOf('early'));
  await draw();
  await waitFor(() => expect(mockApi.reads()).toHaveLength(1));
  expect(screen.queryByRole('button')).toBeNull();
});

test('a teacher already in the room: no ring', async () => {
  mockApi.answer('GET', WINDOW, windowOf('open'));
  mockApi.answer('GET', RING, aRingState().refused('already_in_room').build());
  await draw();
  await waitFor(() => expect(mockApi.reads()).toHaveLength(2));
  expect(screen.queryByRole('button')).toBeNull();
});

test('a 409 daily_limit shows the refusal', async () => {
  mockApi.answer('GET', WINDOW, windowOf('open'));
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'daily_limit' })));
  await draw();
  await fireEvent.press(await screen.findByRole('button', { name: spoken }));
  expect(await screen.findByText(t.lessonCall.refusal.daily_limit)).toBeTruthy();
});
