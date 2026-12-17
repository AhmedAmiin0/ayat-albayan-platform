import { lessonLiveKeys } from '@ab/client-core';
import { renderHook } from '@testing-library/react-native';
import { freshQueryClient, queryWrapper } from '../testing/query';
import { useCardLive } from './use-card-live';

const mockSocket: { row?: (payload?: unknown) => void; remove: jest.Mock } = {
  remove: jest.fn(async () => 'ok'),
};
jest.mock('../lib/http/supabase', () => {
  const ch = {
    on: (_t: string, _f: unknown, cb: (payload?: unknown) => void) => {
      mockSocket.row = cb;
      return ch;
    },
    subscribe: () => ch,
  };
  return { supabase: { channel: () => ch, removeChannel: () => mockSocket.remove() } };
});

const LESSON = 'a1111111-1111-4111-8111-111111111111';

test('a new lesson card refreshes the running lessons, her list included; leaves on unmount', async () => {
  const client = freshQueryClient();
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const { unmount } = await renderHook(() => useCardLive(), { wrapper: queryWrapper(client) });
  const card = { type: 'lesson_ended', lesson_id: LESSON, minutes: 40 };
  mockSocket.row?.({ eventType: 'INSERT', new: { kind: 'card', card } });
  const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
  for (const key of lessonLiveKeys.runnings()) expect(keys).toContainEqual(key);
  await unmount();
  expect(mockSocket.remove).toHaveBeenCalledTimes(1);
});
