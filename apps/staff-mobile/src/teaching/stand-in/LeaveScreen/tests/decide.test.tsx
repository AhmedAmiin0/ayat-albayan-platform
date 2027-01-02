import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { ScrollView } from 'react-native';
import { t } from '@ab/mobile-kit';
import { LeaveScreen } from '@/teaching/stand-in';
import {
  candidate,
  coverList,
  FIRST,
  firstLesson,
  HUDA,
  LEAVE_ID,
  SARA,
  SECOND,
  secondLesson,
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
const first = firstLesson().build();
const startsAt = first.lesson.starts_at;
const seen = { expectedStartsAt: startsAt, timeOffId: LEAVE_ID };
const second = secondLesson().build();
const toTop = jest.spyOn(ScrollView.prototype, 'scrollTo');
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
/** The names come with a second answer, after the lesson itself. */
const choose = async (name: string | RegExp) =>
  fireEvent.press(await screen.findByRole('radio', { name }));
const wrote = () => mockApi.writes().map(({ path, body }) => [path, body]);

async function show(...rows: Parameters<typeof coverList>) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_leave_lessons_enabled: true });
  mockApi.answer('GET', LIST, coverList(...rows));
  await renderWithQuery(<LeaveScreen />, client);
  await screen.findByText(M.whoHolds);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  const items = [candidate(), candidate({ id: SARA, name: 'سارة حسن', taught_before: true })];
  for (const id of [FIRST, SECOND]) {
    mockApi.answer('GET', `/lessons/${id}/stand-ins`, standIns(...items));
    mockApi.answer('POST', `/lessons/${id}/reschedule`, first.lesson);
    mockApi.answer('POST', `/lessons/${id}/cancel`, [first.lesson]);
    mockApi.answer('POST', `/lessons/${id}/keep-in-leave`, {});
  }
});

test('the proposal is chosen and marked, and nothing is saved by itself', async () => {
  await show(first);
  expect(await screen.findByText('في هذا الموعد: اسمان متاحان')).toBeTruthy();
  const huda = screen.getByRole('radio', { name: new RegExp(`هدى سمير.*${M.suggested}`) });
  expect(huda).toBeChecked();
  expect(screen.getByRole('radio', { name: /سارة حسن/ })).not.toBeChecked();
  expect(screen.getByText(M.womenOnly)).toBeTruthy();
  expect(mockApi.writes()).toHaveLength(0);
});

test('under the choice stands who is told, and the family’s sentence without the leave', async () => {
  await show(first);
  expect(screen.getByText(C.told.stand_in)).toBeTruthy();
  const family = within(screen.getByTestId('family-gets'));
  expect(family.getByText(/طالبة 1.*هدى سمير/)).toBeTruthy();
  await choose(/سارة حسن/);
  expect(family.getByText(/طالبة 1.*سارة حسن/)).toBeTruthy();
  await choose(C.choices.keep);
  expect(screen.getByText(C.told.keep)).toBeTruthy();
  expect(screen.queryByTestId('family-gets')).toBeNull();
});

test('a chosen stand-in is saved for the same hour, then the next lesson comes', async () => {
  await show(first, second);
  await choose(/سارة حسن/);
  mockApi.answer('GET', LIST, coverList(second));
  await press(M.save);
  expect(await screen.findByText(M.savedAnd)).toBeTruthy();
  expect(wrote()).toEqual([
    [`/lessons/${FIRST}/reschedule`, { scope: 'one', startsAt, teacherId: SARA, ...seen }],
  ]);
  expect(await screen.findByText(/الموعد الحالي.*20 يناير/)).toBeTruthy();
  expect(screen.getByRole('radio', { name: /هدى سمير/ })).toBeChecked();
  // Else the next lesson's save button would lie where the last one was just pressed.
  expect(toTop).toHaveBeenCalledWith({ y: 0, animated: false });
});

test('a cancel is the teacher’s, with the one neutral sentence', async () => {
  await show(first);
  await choose(C.choices.cancel);
  mockApi.answer('GET', LIST, coverList());
  await press(M.save);
  expect(await screen.findByText(M.allDecided)).toBeTruthy();
  expect(wrote()).toEqual([
    [`/lessons/${FIRST}/cancel`, { scope: 'one', by: 'teacher', reason: C.cancelReason, ...seen }],
  ]);
});

test('«as usual» names the leave it was answered for', async () => {
  await show(first);
  await choose(C.choices.keep);
  mockApi.answer('GET', LIST, coverList());
  await press(M.save);
  await screen.findByText(M.allDecided);
  const body = { time_off_id: LEAVE_ID, expected_starts_at: startsAt };
  expect(wrote()).toEqual([[`/lessons/${FIRST}/keep-in-leave`, body]]);
});

test('while it saves nothing else can be chosen, so one lesson is never decided twice', async () => {
  await show(first, second);
  mockApi.answer('POST', `/lessons/${FIRST}/reschedule`, new Promise(() => undefined));
  await press(M.save);
  const busy = await screen.findByRole('button', { name: M.saving });
  expect(busy).toBeDisabled();
  expect(screen.getByRole('button', { name: M.skip })).toBeDisabled();
  await choose(/سارة حسن/);
  await choose(C.choices.keep);
  expect(screen.getByRole('radio', { name: /هدى سمير/ })).toBeChecked();
  expect(screen.getByRole('button', { name: M.saving })).toBeDisabled();
  expect(mockApi.writes()).toHaveLength(1);
});

test('passing one over decides nothing and comes round to it again', async () => {
  await show(first, second);
  expect(screen.getByText(M.place.replace('{n}', '1').replace('{of}', '2'))).toBeTruthy();
  await press(M.skip);
  expect(await screen.findByText(/الموعد الحالي.*20 يناير/)).toBeTruthy();
  await press(M.skip);
  expect(await screen.findByText(/الموعد الحالي.*18 يناير/)).toBeTruthy();
  expect(mockApi.writes()).toHaveLength(0);
});

test('the only lesson has nothing to pass on to', async () => {
  await show(first);
  expect(screen.queryByRole('button', { name: M.skip })).toBeNull();
  expect(HUDA).toBe(first.proposed?.id);
});
