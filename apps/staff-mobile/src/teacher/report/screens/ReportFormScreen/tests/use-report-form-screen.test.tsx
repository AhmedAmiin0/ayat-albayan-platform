import { renderHook, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { queryWrapper } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { reportFormQuery } from '@/core/lib/query/report-form';
import { reportErrorText } from '@/teacher/report/hooks/api';
import { useReportFormScreen } from '@/teacher/report/screens/ReportFormScreen/use-report-form-screen';
import { formResponse } from '@/teacher/report/testing/fixtures';
import { createTestQueryClient } from '@/test/query';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: () => false, replace: jest.fn() },
  useLocalSearchParams: () => ({ lessonId: 'l-1', student: 's-2' }),
  usePathname: () => '/teacher/reports/l-1',
}));

const draw = (client = createTestQueryClient()) =>
  renderHook(() => useReportFormScreen({}), { wrapper: queryWrapper(client) });
const failWith = (error: Error) =>
  mockApi.onRead(async () => {
    throw error;
  });

test('offline: the saved form stays, with how old it is and no refusal', async () => {
  const client = createTestQueryClient();
  client.setQueryData(reportFormQuery('l-1').queryKey, formResponse());
  failWith(new TypeError('Network request failed'));
  const { result } = await draw(client);
  await waitFor(() => expect(result.current.failed).toBe(true));
  expect(result.current.data).toBeDefined();
  expect(result.current.subtitle).toContain(t.mobile.lastUpdated.split('{time}')[0]);
  expect(result.current.problem).toBeUndefined();
});

test('refused with nothing saved: says why, and no age of a form that is not there', async () => {
  const refused = new ApiError(403, { code: 'not_your_lesson' });
  failWith(refused);
  const { result } = await draw();
  await waitFor(() => expect(result.current.failed).toBe(true));
  expect(result.current.data).toBeUndefined();
  expect(result.current.subtitle).toBeUndefined();
  expect(result.current.problem).toBe(reportErrorText(refused));
});

test('the form the api answers, opened on the student of the link', async () => {
  mockApi.onRead(async () => formResponse());
  const { result } = await draw();
  await waitFor(() => expect(result.current.data).toBeDefined());
  expect(result.current).toMatchObject({ student: 's-2', failed: false, subtitle: undefined });
});
