import { currentServerNow } from '@ab/client-core';
import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { lesson, student } from '@/portal/portal.fixtures';
import { UpcomingPanel } from './UpcomingPanel';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/room', () => ({
  ...jest.requireActual('@ab/mobile-kit/room'),
  useNativeRoom: () => ({ data: {} }),
}));

const answer = (lessons: unknown[], prepare: object | null = null) => ({
  lessons,
  prepare,
  month: { attended: 0, absent: 0 },
});
/** The lessons read, and an empty resources list for the next lesson. */
const reads = (lessons: unknown[], prepare: object | null = null) =>
  mockApi.onRead(({ path }) =>
    path.endsWith('/resources') ? { items: [] } : answer(lessons, prepare),
  );
const show = () =>
  renderWithQuery(<UpcomingPanel student={student()} own={false} />, freshQueryClient());

beforeEach(() => jest.clearAllMocks());

test('no lesson ahead: the empty note instead of the next-lesson card', async () => {
  reads([]);
  await show();
  expect(await screen.findByText(t.portal.lessonsEmpty)).toBeTruthy();
  expect(screen.queryByText(t.portal.app.lesson.roomNote)).toBeNull();
});

test('a lesson ahead: the next-lesson card and no empty note', async () => {
  reads([lesson(currentServerNow(), 30)]);
  await show();
  expect(await screen.findByText(t.portal.app.lesson.roomNote)).toBeTruthy();
  expect(screen.queryByText(t.portal.lessonsEmpty)).toBeNull();
});

test('the lesson screen’s order: next lesson, resources, last report, then the time change', async () => {
  const own = {
    status: 'scheduled' as const,
    family: { group: false, counts: false, request: null },
  };
  const prepare = {
    homework: 'مراجعة جزء عم',
    next_plan: null,
    report_id: '33333333-3333-4333-8333-333333333333',
    lesson_starts_at: '2026-11-10T16:00:00.000Z',
  };
  reads([lesson(currentServerNow(), 24 * 60, own)], prepare);
  await show();
  const S = t.portal.lessonScreen;
  await screen.findByText(S.reschedule);
  const headers = screen.getAllByRole('header').map((h) => h.props.children);
  const at = (title: string) => headers.indexOf(title);
  expect(at(S.resources)).toBeGreaterThan(-1);
  expect(at(S.resources)).toBeLessThan(at(S.lastReport));
  expect(at(S.lastReport)).toBeLessThan(at(S.reschedule));
  expect(await screen.findByText(S.resourcesEmpty)).toBeTruthy();
  expect(mockApi.reads().map((r) => r.path)).toContainEqual(
    expect.stringMatching(/\/lessons\/22222222-2222-4222-8222-222222222222\/resources$/),
  );
});
