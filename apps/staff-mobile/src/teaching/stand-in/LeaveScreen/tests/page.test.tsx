import { ApiError, refreshStandIns } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { t } from '@ab/mobile-kit';
import { LeaveScreen } from '@/teaching/stand-in';
import {
  candidate,
  coverList,
  FIRST,
  firstLesson,
  LEAVE_ID,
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
const LIST = `/lessons/in-leave/${LEAVE_ID}`;
const MOVE = `/lessons/${FIRST}/reschedule`;
const LEAVES = '/more/leave-lessons';
const first = firstLesson().build();
const second = secondLesson().build();
const never = () => new Promise(() => undefined);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
/** TanStack Query tells the screen a tick after a read starts or ends. */
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const pull = () => screen.getByTestId('refresh-page').props.refreshControl.props;

async function show() {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_leave_lessons_enabled: true });
  mockApi.answer('GET', LIST, coverList(first, second));
  await renderWithQuery(<LeaveScreen />, client);
  await screen.findByText(M.available.one);
  return client;
}

/** The first decision on its way; the list is slow to come again, so only the answer counts. */
async function save() {
  let settle = { done: (): void => undefined, refuse: (_error: Error): void => undefined };
  const answer = new Promise((resolve, reject) => {
    settle = { done: () => resolve(first.lesson), refuse: reject };
  });
  await show();
  mockApi.answer('POST', MOVE, answer);
  mockApi.answer('GET', LIST, never());
  await press(M.save);
  await screen.findByRole('button', { name: M.saving });
  return settle;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockApi.onRead(() => ({ server_now: first.lesson.starts_at, items: [candidate()] }));
});

test('back does not leave while a decision is saved; once its refusal is said it does', async () => {
  const { refuse } = await save();
  await press(t.common.back);
  expect(router.replace).not.toHaveBeenCalled();
  await act(async () => refuse(new ApiError(409, { code: 'gender_missing' })));
  expect(await screen.findByText(t.hr.standIn.errors.gender_missing)).toBeTruthy();
  await press(t.common.back);
  expect(router.replace).toHaveBeenCalledWith(LEAVES);
});

test('back works again as soon as the decision is saved', async () => {
  const { done } = await save();
  await act(async () => done());
  expect(await screen.findByText(M.savedAnd)).toBeTruthy();
  await press(t.common.back);
  expect(router.replace).toHaveBeenCalledWith(LEAVES);
});

test('a read nobody pulled for never shows the pull spinner; the person’s own pull does', async () => {
  const client = await show();
  let come: () => void = () => undefined;
  const list = new Promise((resolve) => (come = () => resolve(coverList(first, second))));
  mockApi.answer('GET', LIST, list);
  const before = mockApi.reads().length;
  refreshStandIns(client, { kind: 'lesson.stand_in_set' });
  await act(tick);
  expect(mockApi.reads().length).toBeGreaterThan(before);
  expect(pull().refreshing).toBe(false);
  await act(async () => pull().onRefresh());
  expect(pull().refreshing).toBe(true);
  come();
  await act(tick);
  expect(pull().refreshing).toBe(false);
});

test('all four choices of a lesson are in view: none hides behind a sideways scroll', async () => {
  await show();
  const choices = screen.getByLabelText(M.decisionFor.replace('{student}', 'طالبة 1'));
  expect(choices.props.horizontal).toBeUndefined();
  expect(StyleSheet.flatten(choices.props.style)).toMatchObject({ flexWrap: 'wrap' });
});
