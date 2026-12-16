import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { mockCall } from '@ab/testing/mock-call';
import { booked, SUN_17 } from '@/booking/testing/fixtures';
import { SAMI_ID } from '@/booking/testing/group';
import { addSami, duplicate, isStudentsRead, KEPT_ID, studentsAnswer } from '@/booking/testing/group-flow';
import { fakeBookingApi, seededClient, walkToConfirm } from '@/booking/testing/test-utils';
import { BookTrialScreen } from './BookTrialScreen';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ leadId: 'a1' }),
}));

const send = jest.fn();
const bodies = () => mockApi.writes().map((w) => w.body as Record<string, unknown>);

beforeEach(() => {
  mockApi.clear();
  send.mockReset().mockRejectedValueOnce(duplicate).mockResolvedValueOnce(booked(SUN_17));
  const api = fakeBookingApi();
  mockApi.onRead(({ path }) =>
    isStudentsRead(path) ? Promise.resolve(studentsAnswer()) : api.fetch(path),
  );
  mockApi.onWrite(() => send());
});

test('a free trial group: every child is booked, no family is asked for an invoice', async () => {
  await renderWithQuery(<BookTrialScreen />, seededClient());
  await walkToConfirm();
  await fireEvent.press(screen.getByRole('button', { name: t.booking.submit }));
  await addSami();
  expect(screen.queryByText(t.booking.invoice.eachFamily)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.booking.bookExisting }));
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  expect(bodies()[1]).toMatchObject({ kind: 'trial', studentIds: [KEPT_ID, SAMI_ID] });
  expect(bodies()[1]).not.toHaveProperty('familyInvoices');
  expect(bodies()[1]).not.toHaveProperty('newStudent');
});

test('with another family’s child added, «new student» gives way to the hint (they would drop)', async () => {
  await renderWithQuery(<BookTrialScreen />, seededClient());
  await walkToConfirm();
  await fireEvent.press(screen.getByRole('button', { name: t.booking.submit }));
  expect(screen.getByRole('button', { name: t.booking.newAnyway })).toBeTruthy();
  expect(screen.queryByText(t.booking.groupKeepsChild)).toBeNull();
  await addSami();
  expect(screen.queryByRole('button', { name: t.booking.newAnyway })).toBeNull();
  expect(screen.getByText(t.booking.groupKeepsChild)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: `${t.booking.removeFromLesson} — سامي` }));
  await fireEvent.press(screen.getByRole('button', { name: t.booking.newAnyway }));
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  expect(bodies()[1]).toMatchObject({ force: true, newStudent: { name: 'يوسف' } });
  expect(bodies()[1]).not.toHaveProperty('studentIds');
});
