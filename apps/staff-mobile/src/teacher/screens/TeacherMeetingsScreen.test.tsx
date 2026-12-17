import { screen } from '@testing-library/react-native';
import { pathKey, t } from '@ab/mobile-kit';
import { MeetingsScreen } from '@/meetings';
import { renderWithQuery, teacherPagesClient } from '@/test/query';
import { TeacherMeetingsScreen } from './TeacherMeetingsScreen';
import { mockCall } from '@ab/testing/mock-call';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useSegments: () => ['teacher'],
}));
const mockApi = mockCall();
mockApi.onRead(async () => []);
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const INSTANT = t.meetings.new;
const SCHEDULED = t.meetingInvites.scheduledItem;
const button = (name: string) => screen.queryByRole('button', { name });

test('the teacher sees only the start buttons her meetings keys allow', async () => {
  const client = teacherPagesClient(false);
  client.setQueryData(pathKey('/auth/me'), { role: 'teacher', permissions: ['meetings.write'] });
  await renderWithQuery(<TeacherMeetingsScreen />, client);
  expect(await screen.findByRole('button', { name: SCHEDULED })).toBeTruthy();
  expect(button(INSTANT)).toBeNull();
});

test('with meetings.instant too, both buttons', async () => {
  const client = teacherPagesClient(false);
  const permissions = ['meetings.write', 'meetings.instant'];
  client.setQueryData(pathKey('/auth/me'), { role: 'teacher', permissions });
  await renderWithQuery(<TeacherMeetingsScreen />, client);
  expect(await screen.findByRole('button', { name: INSTANT })).toBeTruthy();
  expect(button(SCHEDULED)).toBeTruthy();
});

test('admin, sales and assistant (the shared screen, no props): both buttons', async () => {
  await renderWithQuery(<MeetingsScreen />, teacherPagesClient(false));
  expect(await screen.findByRole('button', { name: INSTANT })).toBeTruthy();
  expect(button(SCHEDULED)).toBeTruthy();
});
