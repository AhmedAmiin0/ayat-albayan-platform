import { joinTracker, onShowNewest } from '@ab/client-core';
import { QueryClient } from '@tanstack/react-query';
import { isChatPush, isOpenChatPush, refreshOnChatPush, showNewestOnChatTap } from './chat-push';

const CHILD = '22222222-2222-4222-8222-222222222222';
const SIBLING = '33333333-3333-4333-8333-333333333333';
const chat = (studentId: unknown) => ({ kind: 'channel_message', studentId });
const OTHERS = [
  { kind: 'lesson_live', studentId: CHILD },
  { kind: 7 },
  {},
  null,
  'channel_message',
];

const spied = () => {
  const client = new QueryClient();
  const invalidate = jest.spyOn(client, 'invalidateQueries').mockResolvedValue(undefined);
  return { client, refreshed: () => invalidate.mock.calls.map(([f]) => f?.queryKey) };
};

test('only a chat message’s own kind is a chat push, even without a readable child', () => {
  expect([isChatPush(chat(CHILD)), isChatPush(chat('../x'))]).toEqual([true, true]);
  for (const other of OTHERS) expect(isChatPush(other)).toBe(false);
});

test('a push is about the chat on the screen: that child’s, that reader’s, while it is joined', () => {
  const open = joinTracker({ audience: 'portal', studentId: CHILD });
  expect(isOpenChatPush(chat(CHILD), 'portal')).toBe(false);
  open(true);
  expect(isOpenChatPush(chat(CHILD), 'portal')).toBe(true);
  expect(isOpenChatPush(chat(SIBLING), 'portal')).toBe(false);
  expect(isOpenChatPush(chat(CHILD), 'teacher')).toBe(false);
  for (const other of [...OTHERS, chat('../x')])
    expect(isOpenChatPush(other, 'portal')).toBe(false);
  open(false);
  expect(isOpenChatPush(chat(CHILD), 'portal')).toBe(false);
});

test('a chat push reads that chat again, and what shows its unread messages', () => {
  const family = spied();
  refreshOnChatPush(family.client, chat(CHILD), 'portal');
  const unread = ['portal', 'students', CHILD, 'channel', 'unread'];
  expect(family.refreshed()).toEqual([['channel', 'portal', CHILD], unread]);
  const teacher = spied();
  refreshOnChatPush(teacher.client, chat(CHILD), 'teacher');
  const list = ['channel', 'teacher', 'list'];
  expect(teacher.refreshed()).toEqual([['channel', 'teacher', CHILD], list]);
});

test('any other push, or a chat push without a readable child, refreshes nothing', () => {
  const { client, refreshed } = spied();
  for (const data of [...OTHERS, chat('../x')]) refreshOnChatPush(client, data, 'portal');
  expect(refreshed()).toEqual([]);
});

test('a tapped chat notice asks that reader’s chat for its newest message, no other push does', () => {
  const asked = jest.fn();
  const stop = onShowNewest({ audience: 'teacher', studentId: CHILD }, asked);
  for (const data of [...OTHERS, chat('../x'), chat(SIBLING)]) showNewestOnChatTap(data, 'teacher');
  showNewestOnChatTap(chat(CHILD), 'portal');
  expect(asked).not.toHaveBeenCalled();
  showNewestOnChatTap(chat(CHILD), 'teacher');
  expect(asked).toHaveBeenCalledTimes(1);
  stop();
});
