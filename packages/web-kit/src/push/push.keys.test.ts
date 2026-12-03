import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { pushKeys } from './push.keys';

describe('pushKeys', () => {
  it('keeps the key shapes the bell and the push toggle already cache under', () => {
    expect(pushKeys.notifications).toEqual(['notifications']);
    expect(pushKeys.notificationList).toEqual(['notifications', 'list']);
    expect(pushKeys.webPushKey).toEqual(['web-push', 'key']);
  });

  it('refreshes the bell after marking read, and never the push key', async () => {
    const client = new QueryClient();
    client.setQueryData(pushKeys.notificationList, []);
    client.setQueryData(pushKeys.webPushKey, 'k');
    await client.invalidateQueries({ queryKey: pushKeys.notifications, refetchType: 'none' });
    expect(client.getQueryState(pushKeys.notificationList)?.isInvalidated).toBe(true);
    expect(client.getQueryState(pushKeys.webPushKey)?.isInvalidated).toBe(false);
  });
});
