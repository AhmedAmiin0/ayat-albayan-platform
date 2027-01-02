import { ApiError } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { LeaveScreen } from '@/teaching/stand-in';
import {
  candidate,
  coverList,
  FIRST,
  firstLesson,
  LEAVE_ID,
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
const MOVE = `/lessons/${FIRST}/reschedule`;
const first = firstLesson().build();
const second = secondLesson().build();
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const refuse = (path: string, error: Error) => mockApi.answer('POST', path, Promise.reject(error));

async function show(...rows: Parameters<typeof coverList>) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_leave_lessons_enabled: true });
  mockApi.answer('GET', LIST, coverList(...rows));
  await renderWithQuery(<LeaveScreen />, client);
  await screen.findByRole('button', { name: M.save });
}
const pull = () =>
  act(async () => screen.getByTestId('refresh-page').props.refreshControl.props.onRefresh());

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockApi.onRead(({ path }) => (path.endsWith('/stand-ins') ? standIns(candidate()) : undefined));
});

test('a refused row stays with its reason, and the choice can be changed', async () => {
  refuse(MOVE, new ApiError(409, { code: 'gender_missing' }));
  await show(first, second);
  await press(M.save);
  expect(await screen.findByText(C.errors.gender_missing)).toBeTruthy();
  expect(screen.getByText(/الموعد الحالي.*18 يناير/)).toBeTruthy();
  expect(screen.queryByText(M.savedAnd)).toBeNull();
  await fireEvent.press(screen.getByRole('radio', { name: C.choices.keep }));
  expect(screen.queryByText(C.errors.gender_missing)).toBeNull();
});

test('the hour was taken since: it says which clash', async () => {
  const conflicts = [{ kind: 'teacher_busy', startsAt: first.lesson.starts_at }];
  refuse(MOVE, new ApiError(409, { code: 'conflict', conflicts }));
  await show(first);
  await press(M.save);
  expect(await screen.findByText(t.booking.conflictTitle)).toBeTruthy();
  expect(screen.getByRole('button', { name: M.save })).toBeTruthy();
});

test('refused because somebody else decided: it says so, and the next one waits', async () => {
  refuse(MOVE, new ApiError(409, { code: 'invalid_transition' }));
  await show(first, second);
  mockApi.answer('GET', LIST, coverList(second));
  await press(M.save);
  expect(await screen.findByText(C.errors.leave_decided)).toBeTruthy();
  expect(screen.queryByRole('button', { name: M.save })).toBeNull();
  await press(M.skip);
  expect(await screen.findByText(/الموعد الحالي.*20 يناير/)).toBeTruthy();
});

test('decided elsewhere while the row is open: no other lesson slips under the button', async () => {
  await show(first, second);
  mockApi.answer('GET', LIST, coverList(second));
  await pull();
  expect(await screen.findByText(C.errors.leave_decided)).toBeTruthy();
  expect(screen.queryByRole('button', { name: M.save })).toBeNull();
  expect(mockApi.writes()).toHaveLength(0);
});

test('offline before the answer: the row stays and nobody says it failed', async () => {
  refuse(MOVE, new TypeError('Network request failed'));
  await show(first);
  const before = mockApi.reads().length;
  await press(M.save);
  expect(await screen.findByText(M.offline)).toBeTruthy();
  expect(mockApi.reads().length).toBeGreaterThan(before);
});

test('no answer, and the lesson left the list: it was probably saved by this phone', async () => {
  refuse(MOVE, new TypeError('Network request failed'));
  await show(first, second);
  mockApi.answer('GET', LIST, coverList(second));
  await press(M.save);
  expect(await screen.findByText(M.probablySaved)).toBeTruthy();
  expect(screen.queryByText(C.errors.leave_decided)).toBeNull();
});

test.each([502, 503, 504])('a %s, and the lesson left the list: probably saved too', async (status) => {
  refuse(MOVE, new ApiError(status, null));
  await show(first, second);
  mockApi.answer('GET', LIST, coverList(second));
  await press(M.save);
  expect(await screen.findByText(M.probablySaved)).toBeTruthy();
});

test('kept as usual, and asked again: it is open once more on the same screen', async () => {
  mockApi.answer('POST', `/lessons/${FIRST}/keep-in-leave`, { told: true });
  await show(first);
  mockApi.answer('GET', LIST, coverList());
  await fireEvent.press(screen.getByRole('radio', { name: C.choices.keep }));
  await press(M.save);
  expect(await screen.findByText(M.allDecided)).toBeTruthy();
  mockApi.answer('GET', LIST, coverList(first));
  await pull();
  await press(M.skip);
  expect(await screen.findByText(/الموعد الحالي.*18 يناير/)).toBeTruthy();
  expect(screen.getByRole('button', { name: M.save })).toBeTruthy();
});

test('saved, but the list cannot be read again: the saved one is not asked twice', async () => {
  mockApi.answer('POST', MOVE, first.lesson);
  await show(first, second);
  mockApi.answer('GET', LIST, Promise.reject(new TypeError('Network request failed')));
  await press(M.save);
  expect(await screen.findByText(M.savedAnd)).toBeTruthy();
  expect(screen.getByText(/الموعد الحالي.*20 يناير/)).toBeTruthy();
  expect(screen.queryByText(/الموعد الحالي.*18 يناير/)).toBeNull();
});
