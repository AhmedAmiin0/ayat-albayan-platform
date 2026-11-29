import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { StudentsScreen } from '@/students/screens/StudentsScreen';
import { listItem, page } from '@/students/shared/test-data';
import { mockCall } from '@ab/testing/mock-call';

const L = t.mobileStudentFile.list;
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const counts = {
  new: 6,
  trial: 2,
  pending_subscription: 7,
  active: 5,
  pending_renewal: 4,
  expired: 8,
  paused: 1,
  churned: 3,
};
function serve() {
  mockApi.onRead(async ({ path }) => {
    if (path.startsWith('/students/status-counts')) return counts;
    if (path === '/students/teacher-options')
      return [
        { id: 'a1b2c3d4-0000-4000-8000-000000000001', display_name_ar: 'منى', meeting_link: null },
      ];
    return page([listItem()]);
  });
}
const listCalls = () =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .map((c: unknown[]) => String(c[0]))
    .filter((p) => p.startsWith('/students?'));

beforeEach(() => mockApi.reset('read'));

test('status pills show the API counts, and picking one filters the list on the server', async () => {
  serve();
  await renderWithQuery(<StudentsScreen />);
  expect(
    await screen.findByRole('tab', { name: `${t.enums.studentStatus.active} 5` }),
  ).toBeTruthy();
  expect(screen.getByRole('tab', { name: `${L.statusAll} 36` })).toBeTruthy();
  expect(
    screen.getByRole('tab', { name: `${t.enums.studentStatus.pending_renewal} 4` }),
  ).toBeTruthy();
  expect(screen.getByRole('tab', { name: `${t.enums.studentStatus.expired} 8` })).toBeTruthy();
  expect(screen.getByRole('tab', { name: `${t.enums.studentStatus.new} 6` })).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: `${t.enums.studentStatus.trial} 2` }));
  await waitFor(() => expect(listCalls().some((p) => p.includes('status=trial'))).toBe(true));
});

test('the panel filters by teacher, program, package, weekly, tz and sorts; clear resets', async () => {
  serve();
  await renderWithQuery(<StudentsScreen />);
  await fireEvent.press(await screen.findByText(L.filtersShow));
  await fireEvent.press(await screen.findByRole('tab', { name: 'منى' }));
  await fireEvent.press(screen.getByRole('tab', { name: t.students.packageFilter.low }));
  await fireEvent.press(screen.getByRole('tab', { name: t.students.weeklyYes }));
  await fireEvent.press(screen.getByRole('tab', { name: t.enums.program.quran }));
  await fireEvent.press(screen.getByRole('tab', { name: L.sort.name }));
  await waitFor(() => {
    const last = listCalls().at(-1) ?? '';
    for (const part of [
      'teacher=a1b2c3d4',
      'package=low',
      'weekly=yes',
      'program=quran',
      'sort=name',
      'dir=asc',
    ])
      expect(last).toContain(part);
  });
  await fireEvent.press(screen.getByText(L.filtersHide));
  expect(screen.getByText(L.active.replace('{n}', '4'))).toBeTruthy();
  await fireEvent.press(screen.getByText(L.clear));
  await waitFor(() => expect(listCalls().at(-1)).toBe('/students?page=1&pageSize=25'));
});

test('a time zone pill filters by tz; the counts follow the other filters', async () => {
  serve();
  await renderWithQuery(<StudentsScreen />);
  await fireEvent.press(await screen.findByText(L.filtersShow));
  await fireEvent.press(await screen.findByRole('tab', { name: new RegExp(t.tz['Africa/Cairo']) }));
  await waitFor(() => expect(listCalls().at(-1)).toContain('tz=Africa%2FCairo'));
  expect(
    mockApi
      .reads()
      .map((r): [string] => [r.path])
      .some(
        (c: unknown[]) =>
          String(c[0]).startsWith('/students/status-counts') &&
          String(c[0]).includes('tz=Africa%2FCairo'),
      ),
  ).toBe(true);
});

test('under a search the pills show no counts (they know the filters only, not the search)', async () => {
  serve();
  await renderWithQuery(<StudentsScreen />);
  expect(
    await screen.findByRole('tab', { name: `${t.enums.studentStatus.active} 5` }),
  ).toBeTruthy();
  const field = screen.getByLabelText(t.students.searchPlaceholder);
  await fireEvent.changeText(field, 'هدى');
  await fireEvent(field, 'submitEditing');
  expect(await screen.findByRole('tab', { name: t.enums.studentStatus.active })).toBeTruthy();
  expect(screen.queryByRole('tab', { name: `${L.statusAll} 36` })).toBeNull();
});
