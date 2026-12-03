import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { TeacherStudentsScreen } from '@/teacher/screens/TeacherStudentsScreen/TeacherStudentsScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onRead(async () => []);
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (h: string) => mockPush(h) } }));

test('the reports list (pending, sent, history) is one row at the top of the students tab', async () => {
  await renderWithQuery(<TeacherStudentsScreen />);
  await fireEvent.press(await screen.findByText(t.teacherNav.reports));
  expect(mockPush).toHaveBeenCalledWith('/teacher/reports');
});
