import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import {
  aBookPage,
  bookPagesOf,
  freshQueryClient,
  MARKED_LINE,
  renderWithQuery,
} from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { LessonPages } from './LessonPages';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const LESSON = '22222222-2222-4222-8222-222222222222';
const PATH = `/lessons/${LESSON}/book-pages`;
const show = () => renderWithQuery(<LessonPages lessonId={LESSON} />, freshQueryClient());
const tab = () => screen.queryByRole('header', { name: t.bookPages.tab });

beforeEach(() => mockApi.reset());

test('marked pages: the part, each page named by its line, and the marked list', async () => {
  mockApi.answer('GET', PATH, bookPagesOf([aBookPage().build()]));
  await show();
  expect(await screen.findByLabelText(MARKED_LINE)).toBeTruthy();
  expect(tab()).toBeTruthy();
  expect(screen.getByRole('header', { name: t.bookPages.marked })).toBeTruthy();
  expect(screen.getByText(MARKED_LINE)).toBeTruthy();
  expect(mockApi.reads()).toContainEqual(expect.objectContaining({ method: 'GET', path: PATH }));
});

test('no marked page: no part at all', async () => {
  mockApi.answer('GET', PATH, bookPagesOf([]));
  await show();
  await waitFor(() => expect(tab()).toBeNull());
  expect(screen.queryByTestId('marked-page')).toBeNull();
  expect(mockApi.reads()).toHaveLength(1);
});

test('while loading: the part with its skeleton, no retry yet', async () => {
  mockApi.onRead(() => new Promise(() => undefined));
  await show();
  expect(tab()).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.mobile.retry })).toBeNull();
});

test('a failed read offers the retry, which reads again', async () => {
  mockApi.onRead(() => Promise.reject(new Error('down')));
  await show();
  const retry = await screen.findByRole('button', { name: t.mobile.retry });
  mockApi.reset();
  mockApi.answer('GET', PATH, bookPagesOf([aBookPage().build()]));
  await fireEvent.press(retry);
  expect(await screen.findByText(MARKED_LINE)).toBeTruthy();
});
