import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { formResponse } from '@/teacher/report/testing/fixtures';
import { ReportFormScreen } from '@/teacher/report/screens/ReportFormScreen';
import { StudentReportFormScreen } from '@/teacher/report/screens/StudentReportFormScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
let mockBeneath = false;
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: () => mockBeneath, replace: jest.fn() },
  useLocalSearchParams: () => ({ lessonId: 'l-1' }),
  usePathname: () => '/teacher/students/report/l-1',
}));

const me = { id: 't-abrar', display_name_ar: 'أبرار', tz: 'Africa/Cairo', students: [] };

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.onRead(async ({ path: p }) => (p === '/teachers/me' ? me : formResponse()));
});

const pressBack = () => fireEvent.press(screen.getByLabelText(t.common.back));

test('opened from the student file: back pops to it', async () => {
  mockBeneath = true;
  await renderWithQuery(<StudentReportFormScreen />);
  await pressBack();
  expect(router.back).toHaveBeenCalled();
});

test('the student file’s form alone (a link): back opens the students list', async () => {
  mockBeneath = false;
  await renderWithQuery(<StudentReportFormScreen />);
  await pressBack();
  expect(router.replace).toHaveBeenCalledWith('/teacher/students');
});

test('the reports stack’s form alone: back opens the reports list, as before', async () => {
  mockBeneath = false;
  await renderWithQuery(<ReportFormScreen />);
  await pressBack();
  expect(router.replace).toHaveBeenCalledWith('/teacher/reports');
});
