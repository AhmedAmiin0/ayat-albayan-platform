import { fireEvent, screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { entriesAnswer, entryOf, type EntriesAnswer } from '@/ops/values/testing/entries-fixtures';
import { groupLabel } from '@/ops/values/lib/value-groups';
import { labelOf } from '@/ops/values/lib/value-text';
import { READER, WRITER } from '@/ops/values/testing/values-fixtures';
import { ValuesScreen } from '@/ops/values/screens/ValuesScreen/ValuesScreen';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/i18n/i18n-overrides', () => ({ refreshOverrides: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
});

const EDIT = t.mobileValues.description.edit;
const HORIZON = labelOf('booking_horizon_weeks');

const open = async (answer: EntriesAnswer) => {
  mockApi.onRead(byPath(entriesAnswer(answer)));
  await renderWithQuery(<ValuesScreen />, createTestQueryClient({ meFromApi: true }));
  await fireEvent.press(
    await screen.findByRole('button', { name: new RegExp(`^(عدّل «)?${HORIZON}`) }),
  );
};

const openComms = async (permissions: string[]) => {
  const entries = [
    entryOf('comms_source', { ownedBy: 'communications', description: 'مصدر الرسائل' }),
  ];
  mockApi.onRead(byPath(entriesAnswer({ permissions, entries })));
  await renderWithQuery(<ValuesScreen />, createTestQueryClient({ meFromApi: true }));
  await screen.findByText(HORIZON);
  await fireEvent.press(
    screen.getByRole('radio', { name: new RegExp(groupLabel('sending').replace(/[()]/g, '.')) }),
  );
  await fireEvent.press(
    await screen.findByRole('button', { name: new RegExp(`^${labelOf('comms_source')}: `) }),
  );
  await screen.findByText('مصدر الرسائل');
};

test('without settings.write: the description is shown, without «عدّل الوصف»', async () => {
  await open({
    permissions: READER,
    entries: [entryOf('booking_horizon_weeks', { description: 'نص المدير' })],
  });
  expect(await screen.findByText('نص المدير')).toBeTruthy();
  expect(screen.queryByRole('button', { name: EDIT })).toBeNull();
});

test('a key owned by «التواصل» needs numbers.manage to edit its description', async () => {
  await openComms(WRITER);
  expect(screen.queryByRole('button', { name: EDIT })).toBeNull();
});

test('with numbers.manage the owned key offers «عدّل الوصف»', async () => {
  await openComms([...WRITER, 'numbers.manage']);
  expect(screen.getByRole('button', { name: EDIT })).toBeTruthy();
});

test("an older API without GET /config/entries: today's hint, no button, no error", async () => {
  await open({ permissions: WRITER, entries: new ApiError(404) });
  expect(await screen.findByText(t.settings.hints.bookingHorizonWeeks)).toBeTruthy();
  expect(screen.queryByRole('button', { name: EDIT })).toBeNull();
  expect(screen.getByLabelText(HORIZON)).toBeTruthy();
});
