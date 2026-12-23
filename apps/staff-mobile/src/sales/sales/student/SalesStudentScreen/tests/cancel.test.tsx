import { counted } from '@ab/core';
import { GRANTABLE_PERMISSIONS, selfPermissionsOf } from '@ab/catalog';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t, pathKey } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { details } from '@/sales/sales/student/fixtures';
import { SalesStudentScreen } from '@/sales/sales/student/SalesStudentScreen/SalesStudentScreen';
import { mockCall } from '@ab/testing/mock-call';

// Package cancel only while the server says the package is unused.

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ id: 'st1' }),
}));

const c = t.subscriptions.cancel;
const CHECK = '/sales/packages/sub2/cancel';
const CANCELLED = { id: 'sub2', status: 'cancelled', cancelledLessons: 0 };
const serve = (block: string | null, post: () => unknown = () => CANCELLED, lessons = 0) => {
  mockApi.onWrite(async () => post());
  mockApi.onRead(async ({ path }) => {
    if (path === '/sales/students/st1') return details({ mine: false });
    if (path === CHECK) return { subscriptionId: 'sub2', block, lessons };
    throw new ApiError(404);
  });
};
const asSales = (permissions: readonly string[]) => {
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), {
    role: 'sales',
    permissions: [...permissions, ...selfPermissionsOf('sales')],
  });
  return client;
};
const SALES = GRANTABLE_PERMISSIONS.filter((p) => p !== 'subscriptions.write');

beforeEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});

test('an unused package of another family’s student: confirm with a reason → POST', async () => {
  serve(null);
  const client = asSales(SALES);
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  await renderWithQuery(<SalesStudentScreen />, client);
  await fireEvent.press(await screen.findByRole('button', { name: c.action }));
  expect(screen.getByText(c.body)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(c.reason), ' أُنشئت بالخطأ ');
  const body = { reason: 'أُنشئت بالخطأ', lessons: 0 };
  await waitFor(async () => {
    const confirm = screen.queryByRole('button', { name: c.confirm });
    if (confirm) await fireEvent.press(confirm);
    expect(mockApi.writes()).toContainEqual({ method: 'POST', path: CHECK, body: body });
  });
  expect(await screen.findByText(c.done)).toBeTruthy();
  for (const queryKey of [['course-actions', 'st1'], ['students'], ['sales'], ['lessons']])
    expect(invalidate).toHaveBeenCalledWith({ queryKey });
});

test('booked lessons: the confirmation counts them and the done note says they went', async () => {
  serve(null, () => ({ ...CANCELLED, cancelledLessons: 8 }), 8);
  await renderWithQuery(<SalesStudentScreen />, asSales(SALES));
  await fireEvent.press(await screen.findByRole('button', { name: c.action }));
  expect(await screen.findByText(counted(c.lessons, 8))).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
  expect(await screen.findByText(counted(c.doneLessons, 8))).toBeTruthy();
});

test.each(['has_lessons', 'has_payments', 'already_cancelled', 'has_commission'])(
  'hidden on %s',
  async (block) => {
    serve(block);
    await renderWithQuery(<SalesStudentScreen />, asSales(SALES));
    await waitFor(() => expect(mockApi.reads()).toContainEqual({ method: 'GET', path: CHECK }));
    await screen.findByRole('header', { name: details({ mine: false }).student.name });
    expect(screen.queryByRole('button', { name: c.action })).toBeNull();
  },
);

test('a 409 has_lessons while the check still allows it says the count changed', async () => {
  serve(null, () => {
    throw new ApiError(409, { code: 'has_lessons' });
  });
  await renderWithQuery(<SalesStudentScreen />, asSales(SALES));
  await fireEvent.press(await screen.findByRole('button', { name: c.action }));
  await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
  expect(await screen.findByText(c.lessonsChanged)).toBeTruthy();
});

test('without subscriptions.stop: no check, no button', async () => {
  serve(null);
  await renderWithQuery(
    <SalesStudentScreen />,
    asSales(SALES.filter((p) => p !== 'subscriptions.stop')),
  );
  await screen.findByRole('header', { name: details({ mine: false }).student.name });
  expect(mockApi.reads()).not.toContainEqual({ method: 'GET', path: CHECK });
  expect(screen.queryByRole('button', { name: c.action })).toBeNull();
});
