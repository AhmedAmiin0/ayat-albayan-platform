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
const HELD = '44444444-4444-4444-8444-444444444444';
const heldRow = {
  ...{ lesson_id: HELD, starts_at: '2026-11-10T16:00:00.000Z', ends_at: '2026-11-10T16:30:00.000Z' },
  ...{ teacher: { display_name_ar: 'أبرار', display_name_en: null }, outcome: 'attended' },
  ...{ absence_reason: null, report_id: null, recording_id: null },
};
const heldItem = {
  ...{ id: '55555555-5555-4555-8555-555555555555', lesson_id: HELD, kind: 'link', title: 'ورد' },
  ...{ url: 'https://example.org/w', mime: null, size_bytes: null, duration_ms: null },
  created_at: '2026-11-10T16:10:00.000Z',
};
/** The held lesson has one resource; the next lesson none. */
const resourcesOf = (path: string) => ({ items: path.includes(HELD) ? [heldItem] : [] });
const READS: [RegExp, (path: string, given: Given) => unknown][] = [
  [/\/resources$/, (path) => resourcesOf(path)],
  [/\/history\?/, (_path, given) => ({ rows: given.held ? [heldRow] : [], next_cursor: null })],
];
interface Given {
  lessons: unknown[];
  prepare: object | null;
  held: boolean;
}
/** The lessons read, the attended list and each lesson's resources. */
const reads = (lessons: unknown[], prepare: object | null = null, held = false) =>
  mockApi.onRead(({ path }) => {
    const given = { lessons, prepare, held };
    const read = READS.find(([pattern]) => pattern.test(path))?.[1];
    return read ? read(path, given) : answer(lessons, prepare);
  });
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

test('after a lesson: the last held lesson’s materials stay under their own title', async () => {
  reads([], null, true);
  await show();
  const S = t.portal.lessonScreen;
  expect(await screen.findByRole('header', { name: S.previousResources })).toBeTruthy();
  expect(await screen.findByText('ورد')).toBeTruthy();
});

test('no lesson held yet: no section for it', async () => {
  reads([lesson(currentServerNow(), 30)]);
  await show();
  expect(await screen.findByText(t.portal.app.lesson.roomNote)).toBeTruthy();
  expect(screen.queryByRole('header', { name: t.portal.lessonScreen.previousResources })).toBeNull();
});
