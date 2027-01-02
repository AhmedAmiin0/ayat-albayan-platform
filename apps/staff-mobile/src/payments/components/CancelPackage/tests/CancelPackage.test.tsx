import { counted } from '@ab/core';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { CancelPackage } from '@/payments/components/CancelPackage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const c = t.subscriptions.cancel;
const ID = 'sub1';
const lessonsLine = (n: number) => counted(c.lessons, n);
const serve = (lessons: number) =>
  mockApi.onRead(async () => ({ subscriptionId: ID, block: null, lessons }));
const open = async (cancel = jest.fn().mockResolvedValue({}), onDone = jest.fn()) => {
  await renderWithQuery(
    <CancelPackage subscriptionId={ID} cancel={cancel} stale={[]} onDone={onDone} />,
  );
  await fireEvent.press(screen.getByRole('button', { name: c.action }));
  return { cancel, onDone };
};

beforeEach(() => mockApi.reset('read'));

test('8 booked lessons: the confirmation says they are cancelled with the package', async () => {
  serve(8);
  await open();
  expect(await screen.findByText(lessonsLine(8))).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/sales/packages/sub1/cancel' });
});

test('a course another student shares: says who to take off first, and nothing is sent', async () => {
  const shared = { student: 'ليان', startsAt: '2026-11-04T14:00:00.000Z' };
  const block = 'course_unattributed';
  mockApi.onRead(async () => ({ subscriptionId: ID, block, lessons: 8, shared }));
  const { cancel } = await open();
  expect(await screen.findByText(new RegExp(shared.student))).toBeTruthy();
  expect(screen.queryByText(lessonsLine(8))).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
  expect(cancel).not.toHaveBeenCalled();
});

test('a shared course whose student has no name: the plain reason, and nothing is sent', async () => {
  const shared = { student: '', startsAt: null };
  const block = 'course_unattributed';
  mockApi.onRead(async () => ({ subscriptionId: ID, block, lessons: 8, shared }));
  const { cancel } = await open();
  expect(await screen.findByText(c.errors.course_unattributed)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
  expect(cancel).not.toHaveBeenCalled();
});

test('0 booked lessons: no lessons line', async () => {
  serve(0);
  await open();
  await waitFor(() => expect(mockApi.reads()).not.toHaveLength(0));
  expect(screen.getByText(c.body)).toBeTruthy();
  expect(screen.queryByText(lessonsLine(0))).toBeNull();
});

test('a failed check keeps the confirmation without the line', async () => {
  mockApi.onRead(() => Promise.reject(new Error('down')));
  await open();
  expect(screen.getByText(c.body)).toBeTruthy();
});

test.each([
  ['admin answer', { id: ID, cancelled_lessons: 8 }, 8],
  ['sales answer', { id: ID, cancelledLessons: 3 }, 3],
  ['no count', { id: ID }, 0],
])('%s: onDone gets the cancelled count', async (_name, answer, count) => {
  serve(count);
  const { onDone } = await open(jest.fn().mockResolvedValue(answer));
  await waitFor(async () => {
    await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
    expect(onDone).toHaveBeenCalledWith(count);
  });
});

test('a pending check keeps the confirm from sending; once it answers the body carries the count', async () => {
  let answer: (v: unknown) => void = () => undefined;
  mockApi.onRead(() => new Promise((resolve) => (answer = resolve)));
  const { cancel } = await open();
  await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
  expect(cancel).not.toHaveBeenCalled();
  await act(async () => answer({ subscriptionId: ID, block: null, lessons: 8 }));
  expect(await screen.findByText(lessonsLine(8))).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
  await waitFor(() => expect(cancel).toHaveBeenCalledWith({ lessons: 8 }, expect.anything()));
});

test('a failed check sends no count; a 409 has_lessons reads the check again', async () => {
  mockApi.onRead(() => Promise.reject(new Error('down')));
  const cancel = jest.fn().mockRejectedValue(new ApiError(409, { code: 'has_lessons' }));
  await open(cancel);
  await waitFor(() => expect(mockApi.reads()).toHaveLength(1));
  serve(9);
  await waitFor(async () => {
    await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
    expect(cancel).toHaveBeenCalledWith({}, expect.anything());
  });
  expect(await screen.findByText(lessonsLine(9))).toBeTruthy();
});

test('a 409 has_lessons whose check cannot be read again keeps the refusal', async () => {
  serve(8);
  const cancel = jest.fn().mockRejectedValue(new ApiError(409, { code: 'has_lessons' }));
  await open(cancel);
  expect(await screen.findByText(lessonsLine(8))).toBeTruthy();
  mockApi.onRead(() => Promise.reject(new Error('down')));
  await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
  expect(await screen.findByText(c.errors.has_lessons)).toBeTruthy();
  expect(screen.queryByText(c.lessonsChanged)).toBeNull();
});

test('a 409 has_lessons with the refetched check free says the count changed', async () => {
  serve(8);
  const cancel = jest.fn().mockRejectedValue(new ApiError(409, { code: 'has_lessons' }));
  await open(cancel);
  expect(await screen.findByText(lessonsLine(8))).toBeTruthy();
  serve(9);
  await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
  expect(await screen.findByText(c.lessonsChanged)).toBeTruthy();
  expect(screen.queryByText(c.errors.has_lessons)).toBeNull();
});
