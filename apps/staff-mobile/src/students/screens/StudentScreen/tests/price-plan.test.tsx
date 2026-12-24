import { screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { StudentScreen } from '@/students/screens/StudentScreen/StudentScreen';
import { profile } from '@/students/shared/test-data';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canDismiss: () => true },
  useLocalSearchParams: () => ({ id: 's1' }),
}));

const V1 = '7a000000-0000-4000-8000-000000000001';

test('the admin’s student file has «خطة الأسعار» with «تغيير الخطة»', async () => {
  mockApi.onRead(async ({ path }) => {
    if (path === '/students/s1') return profile;
    if (path === '/students/s1/price-plan')
      return { student_id: 's1', pinned: null, current: { id: V1, version: 1 } };
    if (path === '/price-lists') return { versions: [] };
    throw new ApiError(404);
  });
  await renderWithQuery(<StudentScreen />);
  expect(await screen.findByRole('header', { name: t.mobilePriceLists.plan.title })).toBeTruthy();
  expect(screen.getByRole('button', { name: t.mobilePriceLists.plan.change })).toBeTruthy();
  // A reason or date field low in the file scrolls above the keyboard.
  expect(screen.getByTestId('form-scroll').props.bottomOffset).toBeGreaterThan(0);
});
