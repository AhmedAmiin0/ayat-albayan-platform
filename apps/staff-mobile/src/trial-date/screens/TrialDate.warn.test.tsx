import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { historyOf, trialRow } from '@/trial-date/testing/fixtures';
import { TrialDateScreen } from './TrialDateScreen';
import { fakeTrialApi, fakeTrialSend, walkToReview } from '@/trial-date/testing/test-utils';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ studentId: '44444444-4444-4444-8444-444444444444', name: 'ريم' }),
}));

const lessonId = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
const rows = (n: number) =>
  Array.from({ length: n }, (_, i) =>
    trialRow({ lesson_id: lessonId(i), outcome: i === 0 ? 'upcoming' : 'moved' }),
  );

async function review(count: number) {
  mockApi.onRead(byPath(fakeTrialApi(historyOf(rows(count))).fetch));
  mockApi.onWrite(bySend(fakeTrialSend({})));
  await renderWithQuery(<TrialDateScreen />);
  await walkToReview();
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
});

test('the 2nd date: no warning', async () => {
  await review(1);
  expect(screen.queryByTestId('trial-date-warn')).toBeNull();
});

test('the 3rd date: «… رقم 3 …», and booking stays possible (a warning, not a block)', async () => {
  await review(2);
  expect(screen.getByText(t.trialDate.warn.replace('{n}', '3'))).toBeTruthy();
  expect(await screen.findByRole('button', { name: t.trialDate.submit })).toBeTruthy();
});

test('the 6th date: «… رقم 6 …»', async () => {
  await review(5);
  expect(screen.getByText(t.trialDate.warn.replace('{n}', '6'))).toBeTruthy();
});
