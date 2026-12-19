import { ApiError, currentServerNow } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { aRingState, freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen } from '@testing-library/react-native';
import { FamilyRing } from '@/lessons/FamilyRing';
import { lesson, student } from '@/portal/portal.fixtures';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const MIN = 60_000;
const kid = student();
const iso = (min: number) => new Date(currentServerNow().getTime() + min * MIN).toISOString();
const open = { state: 'open' as const, opens_at: iso(-15), closes_at: iso(40) };
const running = lesson(currentServerNow(), -5, { window: open });
const RING = `/portal/students/${kid.id}/lessons/${running.id}/ring`;
const spoken = `${t.lessonCall.button.toTeacher}${t.common.listSeparator}فاطمة`;
const draw = (l = running) =>
  renderWithQuery(
    <FamilyRing lesson={l} student={kid} now={currentServerNow()} />,
    freshQueryClient(),
  );

beforeEach(() => mockApi.answer('GET', RING, aRingState().build()));
afterEach(() => mockApi.reset());

test('inside the join window: ring the teacher of that lesson for that student', async () => {
  mockApi.answer('POST', RING, { ring_id: running.id, rings_left: 1, ends_at: iso(1) });
  await draw();
  await fireEvent.press(await screen.findByRole('button', { name: spoken }));
  expect(mockApi.writes()).toEqual([expect.objectContaining({ method: 'POST', path: RING })]);
});

test('a declined ring names the teacher', async () => {
  mockApi.answer('GET', RING, aRingState().lastRing('declined').build());
  await draw();
  expect(await screen.findByText(t.lessonCall.button.declined.replace('{name}', 'فاطمة'))).toBeTruthy();
});

test('before the join window: no ring and nothing read', async () => {
  await draw(lesson(currentServerNow(), 120));
  expect(screen.queryByRole('button')).toBeNull();
  expect(mockApi.reads()).toHaveLength(0);
});

test('a 409 daily_limit shows the refusal', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'daily_limit' })));
  await draw();
  await fireEvent.press(await screen.findByRole('button', { name: spoken }));
  expect(await screen.findByText(t.lessonCall.refusal.daily_limit)).toBeTruthy();
});
