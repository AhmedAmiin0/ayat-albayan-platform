import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { confirmingQueryClient } from '@/test/query';
import { mockCall } from '@ab/testing/mock-call';
import { flowRead, openSheet } from './sales-lesson.fixtures';
import { NOW } from './sales-lesson.data';
// The sheet's chat button reads the student file (DetailsChat tests); here reads answer the day.
jest.mock('@/calendar/details/DetailsChat', () => ({ DetailsChat: () => null }));

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

// An academy that requires lesson confirmation; the no-confirm case has its own test.
beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(async ({ path }) => flowRead(path));
  mockApi.reset('write');
  fakeNow(NOW);
});
afterEach(() => jest.useRealTimers());

const open = (who: string) => openSheet(who, confirmingQueryClient());
const a = t.sales.lessonActions;

test("her student's lesson: «تغيير الموعد» and «إلغاء الحلقة», not «للاطلاع فقط»; the name opens «تفاصيل الطالب»", async () => {
  await open('سلمى');
  expect(screen.getByRole('button', { name: a.reschedule })).toBeTruthy();
  expect(screen.getByRole('button', { name: a.cancel })).toBeTruthy();
  expect(screen.queryByText(t.lessons.sheet.readOnly)).toBeNull();
  await fireEvent.press(
    screen.getByRole('button', { name: t.lessons.sheet.openStudent.replace('{name}', 'سلمى') }),
  );
  expect(router.push).toHaveBeenCalledWith('/sales/students/st3', { withAnchor: true });
});

test("another family's lesson (owner 2026-10-28): both actions, no «للاطلاع فقط», the name opens «تفاصيل الطالب»", async () => {
  await open('يوسف أحمد');
  expect(screen.getByRole('button', { name: a.reschedule })).toBeTruthy();
  expect(screen.getByRole('button', { name: a.cancel })).toBeTruthy();
  expect(screen.queryByText(t.lessons.sheet.readOnly)).toBeNull();
  await fireEvent.press(
    screen.getByRole('button', {
      name: t.lessons.sheet.openStudent.replace('{name}', 'يوسف أحمد'),
    }),
  );
  expect(router.push).toHaveBeenCalledWith(expect.stringMatching(/^\/sales\/students\//), {
    withAnchor: true,
  });
});

test('cancel without a reason posts {} to her route; the lesson reads cancelled', async () => {
  mockApi.onWrite(() => ({
    id: 'a1000000-0000-4000-8000-000000000001',
    status: 'cancelled_by_admin',
  }));
  await open('سلمى');
  await fireEvent.press(screen.getByRole('button', { name: a.cancel }));
  expect(screen.getByText(a.cancelTitle)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: a.confirmCancel }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/sales/lessons/l2/cancel',
      body: {},
    }),
  );
  expect(await screen.findByText(a.cancelled)).toBeTruthy();
});

test('while the cancel form is open «تأكيد الحلقة» is hidden: «تأكيد الإلغاء» is the one path until «رجوع»', async () => {
  await open('سلمى');
  expect(screen.getByRole('button', { name: a.confirm })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: a.cancel }));
  expect(screen.getByRole('button', { name: a.confirmCancel })).toBeTruthy();
  expect(screen.queryByRole('button', { name: a.confirm })).toBeNull();
  // The form's back button; the screen header's own comes first.
  const back = screen.getAllByRole('button', { name: t.common.back }).pop();
  if (!back) throw new Error('no «رجوع»');
  await fireEvent.press(back);
  expect(screen.getByRole('button', { name: a.confirm })).toBeTruthy();
});

test('a typed reason is sent trimmed', async () => {
  mockApi.onWrite(() => ({
    id: 'a1000000-0000-4000-8000-000000000001',
    status: 'cancelled_by_admin',
  }));
  await open('سلمى');
  await fireEvent.press(screen.getByRole('button', { name: a.cancel }));
  await fireEvent.changeText(screen.getByLabelText(a.reason), '  سفر الأسرة ');
  await fireEvent.press(screen.getByRole('button', { name: a.confirmCancel }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/sales/lessons/l2/cancel',
      body: { reason: 'سفر الأسرة' },
    }),
  );
});
