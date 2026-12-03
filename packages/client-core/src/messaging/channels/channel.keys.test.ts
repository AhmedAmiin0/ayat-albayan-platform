import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { channelKeys } from './channel.keys';

const REF = { audience: 'teacher', studentId: 's1' } as const;

describe('channelKeys', () => {
  it('keeps the key shapes the chats already cache under', () => {
    expect(channelKeys.teacherList).toEqual(['channel', 'teacher', 'list']);
    expect(channelKeys.reads(REF, 'm1')).toEqual(['channel', 'teacher', 's1', 'reads', 'm1']);
    expect(channelKeys.presence(REF, 5)).toEqual(['presence', 'channel', 'teacher', 's1', 5]);
  });

  it('refreshes a message read list when its chat is refreshed', async () => {
    const client = new QueryClient();
    const reads = channelKeys.reads(REF, 'm1');
    client.setQueryData(reads, []);
    client.setQueryData(channelKeys.teacherList, []);
    await client.invalidateQueries({ queryKey: ['channel', 'teacher', 's1'], refetchType: 'none' });
    expect(client.getQueryState(reads)?.isInvalidated).toBe(true);
    expect(client.getQueryState(channelKeys.teacherList)?.isInvalidated).toBe(false);
  });
});
