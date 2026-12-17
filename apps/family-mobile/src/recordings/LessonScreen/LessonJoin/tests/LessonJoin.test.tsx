import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import type { PortalJoinTarget } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';
import { LessonJoin } from '@/recordings/LessonScreen/LessonJoin';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const MEET = 'https://meet.google.com/abc-defg-hij';
const PATH = '/portal/lessons/L1/join-target';

const target = (over: Partial<PortalJoinTarget>): PortalJoinTarget => ({
  lesson_id: 'L1',
  student_id: 's1',
  tz: 'Africa/Cairo',
  starts_at: '2026-11-15T17:00:00.000Z',
  ends_at: '2026-11-15T17:45:00.000Z',
  opens_at: '2026-11-15T16:45:00.000Z',
  state: 'open',
  url: MEET,
  server_now: '2026-11-15T16:50:00.000Z',
  ...over,
});

beforeEach(() => {
  mockApi.reset();
  jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
});

const renderJoin = () => renderWithQuery(<LessonJoin lessonId="L1" />, freshQueryClient());

test('open: the join button opens the Meet link on press, never by itself', async () => {
  mockApi.answer('GET', PATH, target({}));
  await renderJoin();
  const button = await screen.findByRole('button', { name: t.portal.join });
  expect(Linking.openURL).not.toHaveBeenCalled();
  await fireEvent.press(button);
  expect(Linking.openURL).toHaveBeenCalledWith(MEET);
});

test('open without a link: the family is told to contact the academy', async () => {
  mockApi.answer('GET', PATH, target({ url: null }));
  await renderJoin();
  expect(await screen.findByText(t.portal.joinLink.noLink)).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});

test('early: when the lesson starts, on the student’s clock, and no button', async () => {
  mockApi.answer('GET', PATH, target({ state: 'early', url: null }));
  await renderJoin();
  const line = t.portal.joinLink.early.replace('{time}', 'اليوم 19:00');
  expect(await screen.findByText(line)).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});

test('cancelled: the lesson says so, no button', async () => {
  mockApi.answer('GET', PATH, target({ state: 'cancelled', url: null }));
  await renderJoin();
  expect(await screen.findByText(t.portal.cancelled)).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});

test('ended: nothing extra on the past lesson’s page', async () => {
  mockApi.answer('GET', PATH, target({ state: 'ended', url: null }));
  await renderJoin();
  await waitFor(() => expect(mockApi.reads()).toHaveLength(1));
  expect(screen.toJSON()).toBeNull();
});

test('not this login’s lesson (404): nothing', async () => {
  mockApi.onRead(() => Promise.reject(new ApiError(404, { code: 'not_found' })));
  await renderJoin();
  await waitFor(() => expect(mockApi.reads()).toHaveLength(1));
  expect(screen.toJSON()).toBeNull();
});
