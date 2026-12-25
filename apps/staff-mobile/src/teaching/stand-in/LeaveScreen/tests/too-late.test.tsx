import { ApiError } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { LeaveScreen } from '@/teaching/stand-in';
import {
  candidate,
  coverList,
  FIRST,
  firstLesson,
  LEAVE_ID,
  SECOND,
  secondLesson,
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
const LATER = '2027-01-18T16:00:00.000Z';
const first = firstLesson().build();
const second = secondLesson().build();
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const refuse = (code: string) =>
  mockApi.answer('POST', MOVE, Promise.reject(new ApiError(409, { code })));

async function show(...rows: Parameters<typeof coverList>) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_leave_lessons_enabled: true });
  mockApi.answer('GET', LIST, coverList(...rows));
  await renderWithQuery(<LeaveScreen />, client);
  await screen.findByRole('button', { name: M.save });
}

beforeEach(() => {
  mockApi.reset();
  mockApi.onRead(({ path }) =>
    path.endsWith('/stand-ins')
      ? { server_now: first.lesson.starts_at, items: [candidate()] }
      : undefined,
  );
});

test('it waits for no answer here any more: the reason stays, and the next one is asked for', async () => {
  refuse('leave_decided');
  await show(first, second);
  mockApi.answer('GET', LIST, coverList(second));
  await press(M.save);
  await screen.findByRole('button', { name: M.skip });
  expect(await screen.findByText(C.errors.leave_decided)).toBeTruthy();
  expect(screen.queryByRole('button', { name: M.save })).toBeNull();
  expect(screen.queryByText(M.savedAnd)).toBeNull();
  await press(M.skip);
  expect(await screen.findByText(/الموعد الحالي.*20 يناير/)).toBeTruthy();
  expect(screen.queryByText(C.errors.leave_decided)).toBeNull();
});

test('the last one waits for no answer any more: the reason stands above «nothing left»', async () => {
  refuse('leave_decided');
  await show(first);
  mockApi.answer('GET', LIST, coverList());
  await press(M.save);
  expect(await screen.findByText(M.allDecided)).toBeTruthy();
  expect(screen.getByText(C.errors.leave_decided)).toBeTruthy();
});

test('one saved, the next refused and gone: never «saved» in its place', async () => {
  mockApi.answer('POST', `/lessons/${SECOND}/reschedule`, second.lesson);
  refuse('leave_decided');
  await show(second, first);
  mockApi.answer('GET', LIST, coverList(first));
  await press(M.save);
  expect(await screen.findByText(M.savedAnd)).toBeTruthy();
  mockApi.answer('GET', LIST, coverList());
  await press(M.save);
  expect(await screen.findByText(M.allDecided)).toBeTruthy();
  expect(screen.getByText(C.errors.leave_decided)).toBeTruthy();
  expect(screen.queryByText(M.savedAnd)).toBeNull();
});

test('its hour changed since: the reason, the new hour, and the next save names that hour', async () => {
  refuse('stale_time');
  await show(first, second);
  const moved = firstLesson().lesson(FIRST, LATER, '2027-01-18T17:00:00.000Z').build();
  mockApi.answer('GET', LIST, coverList(moved, second));
  await press(M.save);
  expect(await screen.findByText(M.staleTime)).toBeTruthy();
  expect(await screen.findByText(/الموعد الحالي.*18 يناير.*19:00/)).toBeTruthy();
  expect(screen.getByText(M.staleTime)).toBeTruthy();
  mockApi.answer('POST', MOVE, moved.lesson);
  await press(M.save);
  expect(await screen.findByText(M.savedAnd)).toBeTruthy();
  const seen = { startsAt: LATER, expectedStartsAt: LATER, timeOffId: LEAVE_ID };
  expect(mockApi.writes().at(-1)?.body).toMatchObject(seen);
});

test('the family asked meanwhile: the stand-in is chosen no more, and the way to the request is there', async () => {
  refuse('proposal_pending');
  await show(first);
  mockApi.answer('GET', LIST, coverList(firstLesson().asked(LATER).build()));
  await press(M.save);
  expect(await screen.findByRole('button', { name: M.answerAsked })).toBeTruthy();
  expect(screen.getByText(C.errors.proposal_pending)).toBeTruthy();
  expect(screen.getByRole('radio', { name: C.choices.stand_in })).toBeDisabled();
  expect(screen.getByRole('radio', { name: C.choices.move })).toBeChecked();
});
