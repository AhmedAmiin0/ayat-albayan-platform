import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { LeaveScreen } from '@/teaching/stand-in';
import {
  candidate,
  coverList,
  FIRST,
  firstLesson,
  LEAVE_ID,
  standIns,
} from '@/teaching/stand-in/testing/leave.fixture';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: jest.fn(() => false), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'f8000000-0000-4000-8000-000000000001' }),
}));

const M = t.hr.phone.lessons;
const C = t.hr.standIn;
const LIST = `/lessons/in-leave/${LEAVE_ID}`;
const MOVE = `/lessons/${FIRST}/reschedule`;
const SLOT = '2027-01-22T14:00:00.000Z';
const first = firstLesson().build();
const choice = (name: string) => screen.getByRole('radio', { name });

async function show(row = first) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_leave_lessons_enabled: true });
  mockApi.answer('GET', LIST, coverList(row));
  await renderWithQuery(<LeaveScreen />, client);
  await screen.findByRole('button', { name: M.save });
}

beforeEach(() => {
  // The week the picker opens on starts at the phone's own today.
  jest.useFakeTimers({ now: new Date('2027-01-16T08:00:00.000Z'), advanceTimers: true });
  mockApi.reset();
  mockApi.onRead(({ path }) =>
    path.startsWith('/booking/slots')
      ? { slots: [{ starts_at: SLOT, ends_at: '2027-01-22T15:00:00.000Z', conflicts: [] }] }
      : standIns(candidate()),
  );
});

afterEach(() => jest.useRealTimers());

test('another time: the lesson’s own teacher’s free hours, booked at once', async () => {
  mockApi.answer('POST', MOVE, first.lesson);
  await show();
  await fireEvent.press(choice(C.choices.move));
  expect(screen.getByText(C.told.move)).toBeTruthy();
  expect(screen.getByRole('button', { name: M.save })).toBeDisabled();
  await fireEvent.press(await screen.findByRole('radio', { name: '17:00' }));
  mockApi.answer('GET', LIST, coverList());
  await fireEvent.press(screen.getByRole('button', { name: M.save }));
  await screen.findByText(M.allDecided);
  const seen = { expectedStartsAt: first.lesson.starts_at, timeOffId: LEAVE_ID };
  expect(mockApi.writes().map((w) => w.body)).toEqual([{ scope: 'one', startsAt: SLOT, ...seen }]);
  const slots = mockApi.reads().find(({ path }) => path.startsWith('/booking/slots'));
  expect(slots?.path).toContain(first.lesson.teacher.id);
});

test('nobody fits: said in words, a stand-in cannot be chosen, another time is', async () => {
  await show(firstLesson().nobodyFits().build());
  expect(screen.getByText(M.nobody)).toBeTruthy();
  expect(choice(C.choices.stand_in)).toBeDisabled();
  expect(choice(C.choices.move)).toBeChecked();
  expect(mockApi.reads().some(({ path }) => path.endsWith('/stand-ins'))).toBe(false);
});

test('a lesson of an odd length is moved on the website', async () => {
  const odd = firstLesson().lesson(FIRST, '2027-01-18T14:00:00.000Z', '2027-01-18T14:37:00.000Z');
  await show(odd.build());
  await fireEvent.press(choice(C.choices.move));
  expect(screen.getByText(t.reschedule.badDuration)).toBeTruthy();
  expect(screen.getByRole('button', { name: M.save })).toBeDisabled();
});

test('a time picked while the family waited stays the choice once the request is answered', async () => {
  const pull = (row: typeof first) => {
    mockApi.answer('GET', LIST, coverList(row));
    return act(async () =>
      screen.getByTestId('refresh-page').props.refreshControl.props.onRefresh(),
    );
  };
  await show();
  await pull(firstLesson().asked(SLOT).build());
  await waitFor(() => expect(choice(C.choices.move)).toBeChecked());
  await fireEvent.press(await screen.findByRole('radio', { name: '17:00' }));
  await pull(first);
  await waitFor(() => expect(choice(C.choices.stand_in)).toBeEnabled());
  expect(choice(C.choices.move)).toBeChecked();
  expect(screen.getByRole('button', { name: M.save })).toBeEnabled();
});
