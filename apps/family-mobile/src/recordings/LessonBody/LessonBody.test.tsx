import { callWith, type ApiRequest } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import {
  aBookPage,
  bookPagesOf,
  freshQueryClient,
  MARKED_LINE,
  renderWithQuery,
} from '@ab/mobile-kit/testing';
import { LessonBody } from '@/recordings/LessonBody';
import { lessonPage, rec } from '@/recordings/recordings.fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onRead(() => new Promise(() => undefined));
// The real call() over the fake: a route's params and answer are checked as in the app.
const mockRouteCall = callWith({ request: (sent: ApiRequest) => mockApi.call(sent) });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: ApiRequest) => mockRouteCall(request),
}));

const F = t.lessonFiles;
const part = (n: number) => F.part.replace('{n}', String(n));

beforeEach(() => {
  mockApi.reset('write');
  mockApi.onWrite(() => ({ url: 'https://files.example/x', expires_at: 'x' }));
});

test('one recording: titled the lesson recording, then the report and the files', async () => {
  await renderWithQuery(<LessonBody view={lessonPage()} studentId="s1" />, freshQueryClient());
  expect(screen.getByText(F.recording)).toBeTruthy();
  expect(screen.queryByText(part(1))).toBeNull();
  expect(screen.getByText(F.report)).toBeTruthy();
  expect(screen.getByText(F.reportPdf)).toBeTruthy();
});

test('two parts, newest first from the api: the oldest plays first as part 1', async () => {
  const view = { ...lessonPage(), recordings: [rec('B', 'L1'), rec('A', 'L1')] };
  await renderWithQuery(<LessonBody view={view} studentId="s1" />, freshQueryClient());
  expect(screen.getByText(part(1))).toBeTruthy();
  expect(screen.getByText(part(2))).toBeTruthy();
  const asked = mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .map(([, path]: unknown[]) => path);
  expect(asked.slice(0, 2)).toEqual([
    '/portal/students/s1/recordings/A/url',
    '/portal/students/s1/recordings/B/url',
  ]);
});

test('no report yet: the report pdf sends no request without a report id', async () => {
  const view = { ...lessonPage(), report_id: null };
  await renderWithQuery(<LessonBody view={view} studentId="s1" />, freshQueryClient());
  mockApi.clear('write');
  await fireEvent.press(screen.getByText(F.reportPdf));
  const asked = mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .map(([, path]: unknown[]) => path);
  expect(asked).toEqual([]);
});

test('what the teacher attached to the lesson stays on its page after it ends', async () => {
  const S = '11111111-1111-4111-8111-111111111111';
  const L = '22222222-2222-4222-8222-222222222222';
  const item = {
    ...{ id: '33333333-3333-4333-8333-333333333333', lesson_id: L, kind: 'link', title: 'ورد' },
    ...{ url: 'https://example.org/w', mime: null, size_bytes: null, duration_ms: null },
    created_at: '2026-11-10T16:10:00.000Z',
  };
  mockApi.answer('GET', `/portal/students/${S}/lessons/${L}/resources`, { items: [item] });
  const view = { ...lessonPage(), lesson_id: L };
  await renderWithQuery(<LessonBody view={view} studentId={S} />, freshQueryClient());
  expect(await screen.findByRole('header', { name: t.portal.lessonScreen.resources })).toBeTruthy();
  expect(await screen.findByText('ورد')).toBeTruthy();
});

const LESSON = '22222222-2222-4222-8222-222222222222';
const BOOK_PAGES = `/lessons/${LESSON}/book-pages`;
const pagesTab = () => screen.queryByRole('header', { name: t.bookPages.tab });

test('the lesson with marked book pages: the pages part and each page line', async () => {
  mockApi.answer('GET', BOOK_PAGES, bookPagesOf([aBookPage().build()]));
  const view = { ...lessonPage(), lesson_id: LESSON };
  await renderWithQuery(<LessonBody view={view} studentId="s1" />, freshQueryClient());
  expect(await screen.findByText(MARKED_LINE)).toBeTruthy();
  expect(pagesTab()).toBeTruthy();
  expect(screen.getByLabelText(MARKED_LINE)).toBeTruthy();
});

test('a lesson without marked pages hides the pages part', async () => {
  mockApi.answer('GET', BOOK_PAGES, bookPagesOf([]));
  const view = { ...lessonPage(), lesson_id: LESSON };
  await renderWithQuery(<LessonBody view={view} studentId="s1" />, freshQueryClient());
  await waitFor(() => expect(pagesTab()).toBeNull());
  expect(screen.getByText(F.report)).toBeTruthy();
});
