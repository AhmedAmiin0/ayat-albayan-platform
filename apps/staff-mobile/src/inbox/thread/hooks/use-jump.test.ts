import { act, renderHook } from '@testing-library/react-native';
import type { RefObject } from 'react';
import type { FlatList } from 'react-native';
import { LIT_MS, useJump } from './use-jump';

// The rows can change while the list is on its way to a hit: the chat's notes and calls join late.

interface Row {
  id: string;
}
const NEWEST = { id: 'newest' };
const NOTE = { id: 'note' };
const HIT = { id: 'hit' };
const OLDER = { id: 'older' };

const scrollToIndex = jest.fn();
const scrollToOffset = jest.fn();
const list = { current: { scrollToIndex, scrollToOffset } } as unknown as RefObject<FlatList<Row>>;
const noOlder = { hasNextPage: false } as Parameters<typeof useJump>[2];

const show = (rows: Row[]) =>
  renderHook((p: { rows: Row[] }) => useJump(list, p.rows, noOlder), { initialProps: { rows } });
const to = (index: number) => ({ index, animated: true, viewPosition: 0.5 });

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

test('a note that joins above the hit moves it: the list follows', async () => {
  const hook = await show([NEWEST, HIT]);
  await act(async () => hook.result.current.jump(HIT.id));
  expect(scrollToIndex).toHaveBeenLastCalledWith(to(1));
  await hook.rerender({ rows: [NOTE, NEWEST, HIT] });
  expect(scrollToIndex).toHaveBeenLastCalledWith(to(2));
  expect(scrollToIndex).toHaveBeenCalledTimes(2);
});

test('rows that change without moving the hit scroll nothing again', async () => {
  const hook = await show([NEWEST, HIT]);
  await act(async () => hook.result.current.jump(HIT.id));
  await hook.rerender({ rows: [NEWEST, HIT, OLDER] });
  expect(scrollToIndex).toHaveBeenCalledTimes(1);
});

test('the second try of a row not laid out yet goes where the hit is by then', async () => {
  const hook = await show([NEWEST, HIT]);
  await act(async () => hook.result.current.jump(HIT.id));
  hook.result.current.onScrollToIndexFailed({ index: 1, averageItemLength: 50 });
  await hook.rerender({ rows: [NOTE, NEWEST, HIT] });
  scrollToIndex.mockClear();
  await act(async () => jest.advanceTimersByTime(120));
  expect(scrollToIndex.mock.calls).toEqual([[to(2)]]);
});

test.each<[string, (jumps: ReturnType<typeof useJump>) => void]>([
  ['the light is out', () => jest.advanceTimersByTime(LIT_MS)],
  ['the search closed', (jumps) => jumps.cancel()],
])('once %s, a new row pulls the reader nowhere', async (_when, end) => {
  const hook = await show([NEWEST, HIT]);
  await act(async () => hook.result.current.jump(HIT.id));
  await act(async () => end(hook.result.current));
  await hook.rerender({ rows: [NOTE, NEWEST, HIT] });
  expect(scrollToIndex).toHaveBeenCalledTimes(1);
});
