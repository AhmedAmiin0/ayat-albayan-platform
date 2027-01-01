import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { LeaveScreen } from '@/teaching/stand-in';
import { coverList, FIRST, firstLesson, LEAVE_ID } from '@/teaching/stand-in/testing/leave.fixture';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: {
    navigate: jest.fn(),
    back: jest.fn(),
    canDismiss: jest.fn(() => false),
    replace: jest.fn(),
  },
  useLocalSearchParams: () => ({ id: 'f8000000-0000-4000-8000-000000000001' }),
}));

const M = t.hr.phone.lessons;
const C = t.hr.standIn;
const LIST = `/lessons/in-leave/${LEAVE_ID}`;
const ASKED = '2027-01-19T16:00:00.000Z';
const row = firstLesson().asked(ASKED).build();
const choice = (name: string) => screen.getByRole('radio', { name });
const answer = () => screen.queryByRole('button', { name: M.answerAsked });

async function show(...rows: Parameters<typeof coverList>) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_leave_lessons_enabled: true });
  mockApi.answer('GET', LIST, coverList(...rows));
  await renderWithQuery(<LeaveScreen />, client);
  await screen.findByRole('button', { name: M.save });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockApi.onRead(() => ({ slots: [] }));
});

test('the time the family asked for is shown, another time is chosen, a stand-in cannot be', async () => {
  await show(row);
  expect(screen.getByText(/طلبت الأسرة موعدًا آخر.*19 يناير/)).toBeTruthy();
  expect(screen.getByText(M.askedWhy)).toBeTruthy();
  expect(choice(C.choices.move)).toBeChecked();
  expect(choice(C.choices.stand_in)).toBeDisabled();
  expect(screen.queryByTestId('family-gets')).toBeNull();
  expect(screen.getByRole('button', { name: M.save })).toBeDisabled();
  expect(mockApi.reads().some(({ path }) => path.endsWith('/stand-ins'))).toBe(false);
});

test('the way to the request: the Today screen, where the requests of families are', async () => {
  await show(row);
  await fireEvent.press(screen.getByRole('button', { name: M.answerAsked }));
  expect(jest.mocked(router.navigate).mock.calls).toEqual([['/']]);
  expect(mockApi.writes()).toHaveLength(0);
});

test('nobody waits for an answer: nothing leads to a request', async () => {
  await show(firstLesson().nobodyFits().build());
  expect(answer()).toBeNull();
  expect(screen.queryByText(M.askedWhy)).toBeNull();
});

test('the hour has come: only «as usual» and a cancel, and the person chooses', async () => {
  mockApi.answer('POST', `/lessons/${FIRST}/keep-in-leave`, {});
  await show(firstLesson().started().build());
  expect(screen.getByText(M.started)).toBeTruthy();
  expect(screen.queryByText(M.nobody)).toBeNull();
  const radios = screen.getAllByRole('radio');
  expect(radios).toHaveLength(2);
  for (const radio of radios) expect(radio).not.toBeChecked();
  expect(screen.getByRole('button', { name: M.save })).toBeDisabled();
  expect(mockApi.reads()).toHaveLength(1);
  await fireEvent.press(choice(C.choices.cancel));
  expect(screen.getByText(C.toldStartedCancel)).toBeTruthy();
  await fireEvent.press(choice(C.choices.keep));
  expect(screen.getByText(M.startedKeep)).toBeTruthy();
  mockApi.answer('GET', LIST, coverList());
  await fireEvent.press(screen.getByRole('button', { name: M.save }));
  await screen.findByText(M.allDecided);
  expect(mockApi.writes()).toMatchObject([{ body: { time_off_id: LEAVE_ID } }]);
});

test('its hour came while the family waited: the request is told, answering it is not offered', async () => {
  await show(firstLesson().asked(ASKED).started().build());
  expect(screen.getByText(/طلبت الأسرة موعدًا آخر/)).toBeTruthy();
  expect(answer()).toBeNull();
});
