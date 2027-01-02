import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { SalesCancelLesson } from '@/sales/sales/lesson-actions/SalesCancelLesson';
import { SalesRescheduleForm } from '@/sales/sales/lesson-actions/SalesRescheduleForm';
import { scheduleLesson } from '@/sales/sales/testing/fixtures';
import { RescheduleSheet } from '@/teaching/reschedule/RescheduleSheet';
import { renderWithQuery } from '@/test/query';
import { CancelLesson } from '@/today/components/CancelLesson';
import { jana, lesson, yusuf } from '@/today/testing/fixtures';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockHeld = { list: ['booking.write'] };
jest.mock('@ab/mobile-kit/auth/use-permissions', () => ({
  usePermissions: () => (key: string) => mockHeld.list.includes(key),
}));

const words = t.lessons.everybody;
const names = [yusuf.name, jana.name].join(t.common.listSeparator);
const ofAll = (kind: 'cancel' | 'move') => words[kind].replace('{names}', names);
const TWO = lesson({ id: 'l1', students: [yusuf, jana] });
const cancel = (shown = TWO) => (
  <CancelLesson lesson={shown} onSubmit={jest.fn()} onClose={jest.fn()} />
);

beforeEach(() => {
  mockHeld.list = ['booking.write'];
  mockApi.onRead(async () => ({ teacher_tz: 'Africa/Cairo', step_min: 45, slots: [] }));
  jest.useFakeTimers({ now: new Date('2026-10-01T10:00:00Z'), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

test('the office cancels or moves it for all of them, and has the button for one', async () => {
  await renderWithQuery(cancel());
  expect(screen.getByText(ofAll('cancel'))).toBeTruthy();
  expect(screen.getByText(words.button)).toBeTruthy();
  await renderWithQuery(<RescheduleSheet lesson={TWO} onClose={jest.fn()} />);
  expect(screen.getByText(ofAll('move'))).toBeTruthy();
});

test('a lesson that began: whom it concerns, and no way to take one off', async () => {
  await renderWithQuery(cancel({ ...TWO, starts_at: '2026-10-01T09:59:00.000Z' }));
  expect(screen.getByText(ofAll('cancel'))).toBeTruthy();
  expect(screen.queryByText(words.button)).toBeNull();
  expect(screen.queryByText(words.office)).toBeNull();
});

test('one student: nothing of it', async () => {
  await renderWithQuery(cancel(lesson({ id: 'l1' })));
  expect(screen.queryByText(words.button)).toBeNull();
});

test('the assistant’s own forms, which have no such button, send to the office', async () => {
  const shown = scheduleLesson({ students: [yusuf, jana] });
  await renderWithQuery(<SalesRescheduleForm lesson={shown} onDone={jest.fn()} />);
  expect(screen.getByText(ofAll('move'))).toBeTruthy();
  expect(screen.getByText(words.office)).toBeTruthy();
  const { students } = shown;
  await renderWithQuery(
    <SalesCancelLesson lessonId="l1" students={students} choices={['admin']} onClose={jest.fn()} />,
  );
  expect(screen.getByText(ofAll('cancel'))).toBeTruthy();
});
