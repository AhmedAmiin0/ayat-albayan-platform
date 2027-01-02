import { counted } from '@ab/core';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { answer, held } from '@/teacher/today/testing/day-fixtures';
import { jana, yusuf } from '@/today/testing/fixtures';
import { TeacherTodayScreen } from '@/teacher/screens/TeacherTodayScreen/TeacherTodayScreen';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (h: string) => mockPush(h), navigate: jest.fn() },
}));
jest.mock('@ab/mobile-kit/lib/time/use-now', () => ({
  useNow: () => new Date('2026-10-01T14:00:00Z'),
}));

const S2 = '30000000-0000-4000-8000-0000000000b2';
const sent = {
  id: '30000000-0000-4000-8000-0000000000c1',
  status: 'submitted' as const,
  sent_at: '2026-10-01T13:50:00Z',
};
const both = (first: typeof sent | null, second: typeof sent | null) => ({
  ...held,
  status: 'completed' as const,
  students: [
    { ...yusuf, id: held.students[0]?.id ?? '', report: first },
    { ...jana, id: S2, report: second },
  ],
});
const write = t.reports.group.write.replace('{name}', jana.name);
const FORM = `/teacher/today/report/${held.id}`;

async function open(lesson: ReturnType<typeof both>) {
  jest.clearAllMocks();
  mockApi.onRead(byPath(answer([lesson], [])));
  await renderWithQuery(<TeacherTodayScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: counted(t.today.endedFold, 1) }));
}

test('0 of 2 sent: «write the report», the form chooses the student', async () => {
  await open(both(null, null));
  await fireEvent.press(screen.getByRole('button', { name: t.reports.open }));
  expect(mockPush).toHaveBeenCalledWith(FORM);
});

test('1 of 2 sent: the button and the alert name who is left and open that form', async () => {
  await open(both(sent, null));
  await fireEvent.press(screen.getByRole('button', { name: write }));
  expect(mockPush).toHaveBeenLastCalledWith(`${FORM}?student=${S2}`);
  const alerts = within(screen.getByTestId('today-alerts'));
  await fireEvent.press(alerts.getByText(`اكتب تقرير حلقة ${jana.name}`));
  expect(mockPush).toHaveBeenCalledTimes(2);
  expect(mockPush).toHaveBeenLastCalledWith(`${FORM}?student=${S2}`);
});

test('2 of 2 sent: nobody is named and no report button leads', async () => {
  await open(both(sent, sent));
  expect(screen.queryByRole('button', { name: write })).toBeNull();
  expect(screen.queryByRole('button', { name: t.reports.open })).toBeNull();
});
