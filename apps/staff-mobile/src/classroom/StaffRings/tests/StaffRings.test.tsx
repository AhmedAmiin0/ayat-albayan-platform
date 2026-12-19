import { ApiError } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { aRingState } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderWithQuery } from '@/test/query';
import { StaffRings } from '@/classroom/StaffRings';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const OUT = { id: 'b1111111-1111-4111-8111-111111111111', name: 'يوسف' };
const IN = { id: 'b2222222-2222-4222-8222-222222222222', name: 'مريم' };
const stateOf = (studentId: string) => `/lessons/${LESSON}/ring?student=${studentId}`;
const B = t.lessonCall.button;
const started = { ring_id: LESSON, rings_left: 1, ends_at: '2026-12-18T14:10:30.000Z' };

beforeEach(() => {
  mockApi.answer('GET', stateOf(OUT.id), aRingState().build());
  mockApi.answer('GET', stateOf(IN.id), aRingState().refused('already_in_room').build());
});
afterEach(() => mockApi.reset());

const draw = (open = true) =>
  renderWithQuery(<StaffRings open={open} lessonId={LESSON} students={[OUT, IN]} />);
const ringOut = () => `${B.toStudent}${t.common.listSeparator}${OUT.name}`;

test('a ring for the student not in the room, none for the one inside', async () => {
  await draw();
  expect(await screen.findByRole('button', { name: ringOut() })).toBeTruthy();
  await waitFor(() => expect(mockApi.reads()).toHaveLength(2));
  expect(screen.getAllByRole('button')).toHaveLength(1);
});

test('the press rings that student of that lesson', async () => {
  mockApi.answer('POST', `/lessons/${LESSON}/ring`, started);
  await draw();
  await fireEvent.press(await screen.findByRole('button', { name: ringOut() }));
  const ring = { method: 'POST', path: `/lessons/${LESSON}/ring`, body: { studentId: OUT.id } };
  expect(mockApi.writes()).toEqual([expect.objectContaining(ring)]);
});

test('a 409 daily_limit shows the refusal and reads the state again', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'daily_limit' })));
  await draw();
  await fireEvent.press(await screen.findByRole('button', { name: ringOut() }));
  expect(await screen.findByText(t.lessonCall.refusal.daily_limit)).toBeTruthy();
  await waitFor(() => expect(mockApi.reads().length).toBeGreaterThan(2));
});

test('a declined ring names the student', async () => {
  mockApi.answer('GET', stateOf(OUT.id), aRingState().lastRing('declined').build());
  await draw();
  expect(await screen.findByText(B.declined.replace('{name}', OUT.name))).toBeTruthy();
});

test('outside the join window: no ring and no read', async () => {
  await draw(false);
  expect(screen.queryByRole('button')).toBeNull();
  expect(mockApi.reads()).toHaveLength(0);
});
