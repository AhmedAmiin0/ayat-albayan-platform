import { screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { TeacherTabs } from '@/teacher/components/TeacherTabs/TeacherTabs';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => mockApiFetch(path)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
// The tabs themselves are the router's (routing.teacher.test, ui/GlassTabBar.test); here only what wraps them.
jest.mock('@ab/mobile-kit/ui/tabs/AppNativeTabs', () => {
  const { Text } = jest.requireActual('react-native');
  return { AppNativeTabs: () => <Text>teacher-tabs</Text> };
});
jest.mock('@ab/mobile-kit/lib/session/sign-out', () => ({
  signOutDevice: jest.fn(async () => undefined),
}));

beforeEach(() => mockApiFetch.mockReset());

test('a login with no teacher file: says so and offers sign-out, no tabs', async () => {
  mockApiFetch.mockRejectedValue(new ApiError(404, { code: 'teacher_not_linked' }));
  await renderWithQuery(<TeacherTabs />);
  expect(await screen.findByText(t.teacherDash.notLinked)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.auth.logout })).toBeTruthy();
  expect(screen.queryByText('teacher-tabs')).toBeNull();
  expect(mockApiFetch).toHaveBeenCalledWith('/teachers/me');
});

test('a linked teacher gets her tabs; offline (no answer) the tabs still open on saved data', async () => {
  mockApiFetch.mockResolvedValueOnce({
    id: 't-abrar',
    display_name_ar: 'أبرار',
    tz: 'Africa/Cairo',
    students: [],
  });
  await renderWithQuery(<TeacherTabs />);
  expect(await screen.findByText('teacher-tabs')).toBeTruthy();
  mockApiFetch.mockRejectedValue(new TypeError('Network request failed'));
  await renderWithQuery(<TeacherTabs />);
  expect(screen.getAllByText('teacher-tabs').length).toBeGreaterThan(0);
  expect(screen.queryByText(t.teacherDash.notLinked)).toBeNull();
});
