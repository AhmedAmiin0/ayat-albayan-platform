import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { myStudent } from '@/sales-money/testing/fixtures';
import { renderWithQuery } from '@/test/query';
import { AllStudentsScreen } from '@/sales/sales/screens/AllStudentsScreen';
import { student } from '@/sales/sales/testing/fixtures';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const S = t.assistantPortal.students;
const page = (items: unknown[]) => ({ items, total: items.length, page: 1, pageSize: 25 });
const settle = (rows: unknown) =>
  rows instanceof Error ? Promise.reject(rows) : Promise.resolve(rows);
const mine = (rows: unknown) => (path: string) =>
  path === '/sales/me/students' ? settle(rows) : Promise.resolve(page([student()]));

beforeEach(() => mockApi.reset('read'));

test('«كل الطلاب» is the default and never asks for /sales/me/students', async () => {
  mockApi.onRead(byPath(mine([myStudent()])));
  await renderWithQuery(<AllStudentsScreen />);
  expect(await screen.findByText('يوسف أحمد')).toBeTruthy();
  expect(mockApi.reads()).not.toContainEqual({ method: 'GET', path: '/sales/me/students' });
  expect(screen.getByRole('tab', { name: t.sales.allStudents.title, selected: true })).toBeTruthy();
});

test('«طلابي» filters to GET /sales/me/students: paid or not and my commission, never a price', async () => {
  mockApi.onRead(
    byPath(
      mine([
        myStudent(),
        myStudent({
          id: 's2',
          name: 'جنى',
          code: 'AB-1002',
          first_subscription_paid: false,
          commission: null,
        }),
      ]),
    ),
  );
  await renderWithQuery(<AllStudentsScreen />);
  await fireEvent.press(screen.getByRole('tab', { name: t.assistantPortal.nav.students }));
  expect(await screen.findByText('سهيلة')).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/sales/me/students' });
  expect(screen.getByText(S.paid)).toBeTruthy();
  expect(screen.getByText(S.unpaid)).toBeTruthy();
  expect(screen.getByText(t.assistantPortal.commission.earned)).toBeTruthy();
  expect(screen.queryByLabelText(t.sales.allStudents.search)).toBeNull();
  await fireEvent.press(screen.getByRole('tab', { name: t.sales.allStudents.title }));
  expect(await screen.findByText('يوسف أحمد')).toBeTruthy();
});

test('«طلابي» empty: the web’s words and hint', async () => {
  mockApi.onRead(byPath(mine([])));
  await renderWithQuery(<AllStudentsScreen />);
  await fireEvent.press(screen.getByRole('tab', { name: t.assistantPortal.nav.students }));
  expect(await screen.findByText(S.empty)).toBeTruthy();
  expect(screen.getByText(S.emptyHint)).toBeTruthy();
});

test('«طلابي» failed: the error with a retry', async () => {
  mockApi.onRead(byPath(mine(new Error('offline'))));
  await renderWithQuery(<AllStudentsScreen />);
  await fireEvent.press(screen.getByRole('tab', { name: t.assistantPortal.nav.students }));
  await waitFor(() => expect(screen.getByText(t.sales.loadFailed)).toBeTruthy());
});
