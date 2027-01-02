import { describe, expect, it } from 'vitest';
import { expoMessages } from './expo-push';

// docs/31 §2 item 7: a chat message reaches a sleeping phone at once, and only as a banner.

const RING = 'ExponentPushToken[ring]';
const text = { title: 't', body: 'b' };
const data = { kind: 'channel_message', studentId: 's-1' };

describe('expoMessages: a chat message', () => {
  it('goes with high priority on the default channel, whatever the phone can ring', () => {
    const phones = { ringTokens: [RING], callTokens: [RING] };
    const plain = { to: RING, ...text, data, sound: 'default', channelId: 'default' };
    for (const on of [{}, phones])
      expect(expoMessages({ tokens: [RING], text, data, ...on })).toEqual([
        { ...plain, priority: 'high' },
      ]);
  });

  it('never wakes the staff app’s inbox sync: that is the WhatsApp inbox’s', () => {
    const [chat] = expoMessages({ tokens: [RING], text, data });
    const [inbox] = expoMessages({ tokens: [RING], text, data: { kind: 'new_message' } });
    expect(chat).not.toHaveProperty('_contentAvailable');
    expect(inbox?._contentAvailable).toBe(true);
  });
});
