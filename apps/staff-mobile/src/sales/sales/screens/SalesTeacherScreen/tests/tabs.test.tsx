import type { SalesTeacherOverview } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactElement } from 'react';
import { ApiError, t, ltr } from '@ab/mobile-kit';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { renderWithQuery } from '@/test/query';
import { teacher } from '@/sales/sales/testing/fixtures';
import { SalesTeacherScreen } from '@/sales/sales/screens/SalesTeacherScreen';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ id: 't1' }),
}));
jest.mock('@ab/mobile-kit/lib/clock/device-clock', () => ({ deviceUses24: () => true }));

const o = t.sales.teachers.overview;
const overview: SalesTeacherOverview = {
  weekly: [
    {
      rule_id: 'r1',
      weekday: 0,
      time: '20:00',
      duration_min: 45,
      students: [{ name: 'يوسف أحمد', code: 'AB-0183' }],
    },
  ],
  attendance: {
    days: 30,
    totals: {
      held: 2,
      student_absent: 1,
      cancelled_by_teacher: 0,
      cancelled_by_admin: 1,
      other: 0,
    },
    latest: [
      {
        lesson_id: 'l1',
        starts_at: '2026-10-25T17:00:00.000Z',
        status: 'no_show',
        students: [{ name: 'جنى علي', code: 'AB-0190' }],
      },
    ],
  },
};
const api =
  (over: SalesTeacherOverview | Error = overview) =>
  async (path: string) => {
    if (path === '/sales/teachers') return [teacher()];
    if (over instanceof Error) throw over;
    return over;
  };
const inSales = (node: ReactElement) =>
  renderWithQuery(<TreeBaseProvider value="/sales">{node}</TreeBaseProvider>);
beforeEach(() => {
  mockApi.reset('read');
  jest.mocked(router.push).mockClear();
});

test('«الطلاب» by default, the overview not read until a tab asks; «الجدول» shows the slots in Riyadh with students', async () => {
  mockApi.onRead(byPath(api()));
  await inSales(<SalesTeacherScreen />);
  expect(await screen.findByText('يوسف أحمد')).toBeTruthy();
  expect(
    screen.getByRole('tab', { name: t.sales.teachers.tabs.students }).props.accessibilityState,
  ).toMatchObject({ selected: true });
  expect(mockApi.reads()).not.toContainEqual({
    method: 'GET',
    path: '/sales/teachers/t1/overview',
  });
  await fireEvent.press(screen.getByRole('tab', { name: t.sales.teachers.tabs.schedule }));
  expect(await screen.findByText('الأحد الساعة 20:00 · 45 دقيقة')).toBeTruthy();
  expect(screen.getByText(`يوسف أحمد ${ltr('AB-0183')}`)).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/sales/teachers/t1/overview' });
});

test("«الحضور»: the 30 days' totals and the latest lessons with their status chip", async () => {
  mockApi.onRead(byPath(api()));
  await inSales(<SalesTeacherScreen />);
  await fireEvent.press(await screen.findByRole('tab', { name: t.sales.teachers.tabs.attendance }));
  expect(
    await screen.findByRole('header', { name: o.window.replace('{days}', '30') }),
  ).toBeTruthy();
  expect(screen.getByText(/^عُقدت 2 · غياب الطالب 1/)).toBeTruthy();
  expect(screen.getByText(`جنى علي ${ltr('AB-0190')}`)).toBeTruthy();
  expect(screen.getByText(t.enums.lessonStatus.no_show)).toBeTruthy();
});

test('empty overview: «لا توجد مواعيد أسبوعية» and «لا توجد حلقات»; a failure shows the retry', async () => {
  mockApi.onRead(byPath(api({ weekly: [], attendance: { ...overview.attendance, latest: [] } })));
  const view = await inSales(<SalesTeacherScreen />);
  await fireEvent.press(await screen.findByRole('tab', { name: t.sales.teachers.tabs.schedule }));
  expect(await screen.findByText(o.noWeekly)).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: t.sales.teachers.tabs.attendance }));
  expect(await screen.findByText(o.noLessons)).toBeTruthy();
  await view.unmount();
  mockApi.onRead(byPath(api(new ApiError(500, { code: 'boom' }))));
  await inSales(<SalesTeacherScreen />);
  await fireEvent.press(await screen.findByRole('tab', { name: t.sales.teachers.tabs.schedule }));
  expect(await screen.findByText(t.sales.loadFailed)).toBeTruthy();
});

test("a student row opens «تفاصيل الطالب» in the sales tree and the admin's student file in the admin tree", async () => {
  mockApi.onRead(byPath(api()));
  const view = await inSales(<SalesTeacherScreen />);
  await fireEvent.press(await screen.findByText('يوسف أحمد'));
  expect(router.push).toHaveBeenCalledWith('/sales/students/st1', { withAnchor: true });
  await view.unmount();
  jest.mocked(router.push).mockClear();
  await renderWithQuery(<SalesTeacherScreen />);
  await fireEvent.press(await screen.findByText('يوسف أحمد'));
  expect(router.push).toHaveBeenCalledWith('/students/st1', { withAnchor: true });
});
