import { fireEvent, screen } from '@testing-library/react-native';
import { SUN_17 } from '@/booking/testing/fixtures';
import { ApiError, t } from '@ab/mobile-kit';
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

const clash = { kind: 'teacher_busy', startsAt: SUN_17, endsAt: SUN_17 };

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  mockApi.onRead(byPath(fakeTrialApi(historyOf([trialRow()])).fetch));
});

test('the check finds a clash: the booking’s conflict notice, no «احجز», «اختر موعدًا آخر» back to the slots', async () => {
  mockApi.onWrite(bySend(fakeTrialSend({}, [clash])));
  await renderWithQuery(<TrialDateScreen />);
  await walkToReview();
  expect(await screen.findByText(t.booking.conflictTitle)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.trialDate.submit })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.booking.changeSlot }));
  expect(await screen.findByRole('button', { name: /^17:00/ })).toBeTruthy();
});

test('409 conflict on the booking itself: the same notice', async () => {
  mockApi.onWrite(({ method: _m, path }) =>
    path.endsWith('/check')
      ? Promise.resolve({ conflicts: [] })
      : Promise.reject(new ApiError(409, { code: 'conflict', conflicts: [clash] })),
  );
  await renderWithQuery(<TrialDateScreen />);
  await walkToReview();
  await fireEvent.press(await screen.findByRole('button', { name: t.trialDate.submit }));
  expect(await screen.findByText(t.booking.conflictTitle)).toBeTruthy();
});

test.each(['trial_date_subscribed', 'trial_date_invalid'] as const)(
  '409/400 %s: its own line',
  async (code) => {
    mockApi.onWrite(({ method: _m, path }) =>
      path.endsWith('/check')
        ? Promise.resolve({ conflicts: [] })
        : Promise.reject(new ApiError(409, { code })),
    );
    await renderWithQuery(<TrialDateScreen />);
    await walkToReview();
    await fireEvent.press(await screen.findByRole('button', { name: t.trialDate.submit }));
    expect(await screen.findByText(t.booking.error[code])).toBeTruthy();
  },
);
