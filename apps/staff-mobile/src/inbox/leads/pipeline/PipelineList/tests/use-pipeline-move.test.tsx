import { act, renderHook } from '@testing-library/react-native';
import { queryWrapper } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { router } from 'expo-router';
import { usePipelineMove } from '@/inbox/leads/pipeline/PipelineList/use-pipeline-move';
import { answer, cardIn, pipelineClient } from '@/inbox/leads/pipeline/testing/pipeline-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));

const card = cardIn('contacted');
const clock = { tz: 'Asia/Riyadh', cycle: '24', now: new Date('2026-12-30T07:00:00Z') } as const;
const draw = async () => {
  const input = { base: '', clock, onLeft: jest.fn(), watch: jest.fn() } as const;
  const { result } = await renderHook(() => usePipelineMove(input), {
    wrapper: queryWrapper(pipelineClient()),
  });
  return result;
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

test('a closed stage and the card’s own do nothing, and nothing is picked without a card', async () => {
  const hook = await draw();
  await act(async () => void hook.current.pick(answer('lost')));
  await act(async () => hook.current.start(card));
  await act(async () => void hook.current.pick(answer('trial_done', { kind: 'refused' })));
  await act(async () => void hook.current.pick(answer('contacted', { kind: 'current' })));
  expect(hook.current.moving?.card).toEqual(card);
  expect(mockApi.writes()).toEqual([]);
});

test('back leaves the confirmation but keeps the sheet; close leaves both', async () => {
  const hook = await draw();
  await act(async () => hook.current.start(card));
  await act(async () => void hook.current.pick(answer('lost', { kind: 'confirm' })));
  expect(hook.current.moving?.confirm?.stage).toBe('lost');
  await act(async () => hook.current.back());
  expect(hook.current.moving).toEqual({ card, confirm: null });
  await act(async () => hook.current.close());
  await act(async () => hook.current.back());
  expect(hook.current.moving).toBeNull();
});

test('the chat of a card opens by its number; without one nothing opens', async () => {
  const hook = await draw();
  await act(async () => hook.current.chat({ ...card, phone: null }));
  await act(() => jest.advanceTimersByTimeAsync(400));
  expect(router.push).not.toHaveBeenCalled();
  await act(async () => hook.current.chat(card));
  await act(() => jest.advanceTimersByTimeAsync(400));
  expect(router.push).toHaveBeenCalledTimes(1);
});
