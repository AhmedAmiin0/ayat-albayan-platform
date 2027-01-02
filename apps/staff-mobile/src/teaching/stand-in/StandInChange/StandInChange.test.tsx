import { ApiError } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { useQuery } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { pathKey, t } from '@ab/mobile-kit';
import { StandInChange } from '@/teaching/stand-in';
import { candidate, FIRST, firstLesson, SARA } from '@/teaching/stand-in/testing/leave.fixture';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const S = t.hr.standIn;
const row = firstLesson().build();
const regular_teacher = { id: SARA, display_name_ar: 'سارة حسن', tz: 'Asia/Riyadh' };
const HELD = { ...row.lesson, regular_teacher };
const MOVE = `/lessons/${FIRST}/reschedule`;
const LIST = {
  server_now: '2027-01-10T09:00:00.000Z',
  students: row.students,
  teacher_has_login: true,
  items: [candidate({ id: SARA, name: 'سارة حسن', is_regular: true }), candidate()],
};
const onDone = jest.fn();
const change = () => screen.queryByRole('button', { name: S.change.action });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

/** The sheet's lesson swaps in the row just read, as useLessonDetails does. */
function Sheet({ lesson }: { lesson: typeof row.lesson }) {
  const { data } = useQuery({ queryKey: pathKey('/test/lesson'), queryFn: () => lesson });
  return <StandInChange lesson={data ?? lesson} onDone={onDone} />;
}

async function show(lesson: typeof row.lesson = HELD, on = true) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_leave_lessons_enabled: on });
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions: ['lessons.write'] });
  await renderWithQuery(<Sheet lesson={lesson} />, client);
  return client;
}

beforeEach(() => {
  mockApi.reset();
  onDone.mockClear();
  jest.useFakeTimers({ advanceTimers: true, now: new Date('2027-01-10T09:00:00Z') });
  mockApi.answer('GET', `/lessons/${FIRST}/stand-ins`, LIST);
});
afterEach(() => jest.useRealTimers());

test('a lesson its own teacher holds shows nothing', async () => {
  await show(row.lesson);
  expect(screen.queryByText(/بدلًا من/)).toBeNull();
});

test('whose it is; then another stand-in, at the same hour and for no leave', async () => {
  mockApi.answer('POST', MOVE, row.lesson);
  await show();
  expect(screen.getByText(S.insteadOf.replace('{name}', 'سارة حسن'))).toBeTruthy();
  expect(mockApi.reads()).toHaveLength(0);
  await press(S.change.action);
  await fireEvent.press(await screen.findByRole('radio', { name: /هدى سمير/ }));
  expect(screen.getByText(S.toldChanged)).toBeTruthy();
  await press(S.change.save);
  await waitFor(() => expect(onDone).toHaveBeenCalledWith(`${S.change.done} ${S.toldChanged}`));
  const at = HELD.starts_at;
  expect(mockApi.writes()).toEqual([
    {
      method: 'POST',
      path: MOVE,
      body: { scope: 'one', startsAt: at, teacherId: candidate().id, expectedStartsAt: at },
    },
  ]);
});

test('back to its own teacher: who is told then', async () => {
  await show();
  await press(S.change.action);
  await fireEvent.press(await screen.findByRole('radio', { name: /سارة حسن/ }));
  expect(screen.getByText(S.toldGivenBack)).toBeTruthy();
  await press(t.common.back);
  expect(change()).toBeTruthy();
  expect(mockApi.writes()).toEqual([]);
});

test('a refusal is said and the list stays', async () => {
  mockApi.answer('POST', MOVE, Promise.reject(new ApiError(409, { code: 'gender_rule' })));
  await show();
  await press(S.change.action);
  await fireEvent.press(await screen.findByRole('radio', { name: /هدى سمير/ }));
  await press(S.change.save);
  expect(await screen.findByText(S.errors.gender_rule)).toBeTruthy();
  expect(screen.getByRole('button', { name: S.change.save })).toBeTruthy();
  expect(onDone).not.toHaveBeenCalled();
});

test('a refusal because the lesson moved on is still said, and gone when the list opens', async () => {
  mockApi.answer('POST', MOVE, Promise.reject(new ApiError(409, { code: 'leave_decided' })));
  const client = await show();
  await press(S.change.action);
  await fireEvent.press(await screen.findByRole('radio', { name: /هدى سمير/ }));
  await press(S.change.save);
  await screen.findByText(S.errors.leave_decided);
  const read = (lesson: object) => act(() => client.setQueryData(pathKey('/test/lesson'), lesson));
  await read({ ...HELD, allowed_events: [] });
  await waitFor(() => expect(screen.queryByRole('button', { name: S.change.save })).toBeNull());
  expect(screen.getByText(S.errors.leave_decided)).toBeTruthy();
  await read(HELD);
  await fireEvent.press(await screen.findByRole('button', { name: t.common.back }));
  expect(screen.queryByText(S.errors.leave_decided)).toBeNull();
});

test('its own teacher is still away: says to change the leave first', async () => {
  const items = LIST.items.slice(1);
  mockApi.answer('GET', `/lessons/${FIRST}/stand-ins`, { ...LIST, items, regular_on_leave: true });
  await show();
  await press(S.change.action);
  const line = S.change.regularAway.replace('{name}', 'سارة حسن');
  expect(await screen.findByText(line)).toBeTruthy();
});

test.each([
  ['its hour has come', { ...HELD, starts_at: '2027-01-10T08:59:00.000Z' }, true],
  ['it may not be moved any more', { ...HELD, allowed_events: [] }, true],
  ['the part is off', HELD, false],
])('only the line stays when %s', async (_why, lesson, on) => {
  await show(lesson, on);
  expect(screen.getByText(/بدلًا من/)).toBeTruthy();
  expect(change()).toBeNull();
});
