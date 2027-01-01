import { screen } from '@testing-library/react-native';
import { renderWithQuery } from '@/test/query';
import { lesson } from '@/today/testing/fixtures';
import { ScheduleSheet } from './ScheduleSheet';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onRead(() => new Promise(() => undefined));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock('@ab/mobile-kit/lib/time/use-now', () => ({
  useNow: () => new Date('2026-10-01T13:05:00Z'),
}));

// The schedule's sheet follows Today's: the classroom only where it is her way in.
test('a live classroom lesson offers the classroom join', async () => {
  await renderWithQuery(
    <ScheduleSheet lesson={lesson({ id: 'a', platform_classroom: true })} onClose={jest.fn()} />,
  );
  expect(screen.getByTestId('join-classroom')).toBeTruthy();
});

test('a lesson with its own meeting link offers no classroom join (the family is not there)', async () => {
  const own = lesson({
    id: 'b',
    platform_classroom: false,
    meeting_link: 'https://meet.google.com/x',
  });
  await renderWithQuery(<ScheduleSheet lesson={own} onClose={jest.fn()} />);
  expect(screen.queryByTestId('join-classroom')).toBeNull();
});
