import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { SchedulePeriod } from '@ab/schedule';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { teacherScheduleView } from '@/calendar';
import { renderWithQuery } from '@/test/query';
import { answered } from '@/today/testing/answered';
import { jana, lesson, yusuf } from '@/today/testing/fixtures';
import { TeacherScheduleScreen } from '@/teacher/screens/TeacherScheduleScreen/TeacherScheduleScreen';

// One of two reports is sent, so the lesson is already «held»: her schedule must not say so.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock('@ab/mobile-kit/lib/time/use-now', () => ({
  useNow: () => new Date('2026-10-01T14:00:00Z'),
}));

const report = { id: 'r', status: 'submitted' as const };
const held = answered(
  lesson({
    id: 'l1',
    status: 'completed',
    students: [
      { ...yusuf, report },
      { ...jana, report: null },
    ],
  }),
);
const waiting = held.students[1]?.id ?? '';
const LEFT = `بقي تقرير ${jana.name}`;
const HELD = t.enums.lessonStatus.completed;

test.each(['day', 'week'] as const)(
  'her %s: held with no report yet names both',
  async (period) => {
    const none = { ...held, students: held.students.map((s) => ({ ...s, report: null })) };
    mockApi.onRead(({ path }) =>
      Promise.resolve(path.startsWith('/teachers/me/lessons') ? [none] : []),
    );
    await open(period);
    const both = new RegExp(`بقي تقريرا ${yusuf.name} و${jana.name}`);
    const found = {
      day: () => screen.findByText(both),
      week: () => screen.findByRole('button', { name: both }),
    };
    expect(await found[period]()).toBeTruthy();
    expect(screen.queryByText(HELD)).toBeNull();
  },
);

async function open(period: SchedulePeriod) {
  teacherScheduleView.setState({ period });
  await renderWithQuery(<TeacherScheduleScreen />);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.onRead(async ({ path }) => (path.startsWith('/teachers/me/lessons') ? [held] : []));
});

test('her day: the row names who is left; its sheet opens that student’s form', async () => {
  await open('day');
  expect(await screen.findByText(LEFT)).toBeTruthy();
  expect(screen.queryByText(HELD)).toBeNull();
  await fireEvent.press(screen.getByText(LEFT));
  const write = t.reports.group.write.replace('{name}', jana.name);
  await fireEvent.press(screen.getByRole('button', { name: write }));
  expect(router.push).toHaveBeenCalledWith(`/teacher/reports/${held.id}?student=${waiting}`, {
    withAnchor: true,
  });
});

test('her week: the block says who is left', async () => {
  await open('week');
  expect(await screen.findByRole('button', { name: new RegExp(LEFT) })).toBeTruthy();
  expect(screen.queryByRole('button', { name: new RegExp(HELD) })).toBeNull();
});

test('her day: a long word is capped, so it never squeezes the names', async () => {
  await open('day');
  await screen.findByText(LEFT);
  expect(screen.getByTestId('word-chip')).toHaveStyle({ maxWidth: 140 });
});
