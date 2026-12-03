import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { TeacherChatsScreen } from '@/teacher/screens/TeacherChatsScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.answer('GET', '/chat-lists', []);
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canDismiss: () => false, replace: jest.fn() },
}));

beforeEach(() => mockApi.onRead(() => ({ items: [], total: 0, page: 1, pageSize: 25 })));

test('opened from a row in More, not drawn as a tab: back returns to More', async () => {
  await renderWithQuery(<TeacherChatsScreen />);
  await fireEvent.press(await screen.findByLabelText(t.common.back));
  expect(router.replace).toHaveBeenCalledWith('/teacher/more');
});
