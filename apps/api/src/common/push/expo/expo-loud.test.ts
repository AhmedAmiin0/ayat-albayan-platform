import { describe, expect, it } from 'vitest';
import { loudFields } from './expo-loud';
import { expoMessages } from './expo-push';

// docs/76 §9: the ring from inside the lesson rings like the attend ring, without its buttons,
// and Expo may drop it after 30 s (ttl), when the call screen is over.

const RING = 'ExponentPushToken[ring]';
const PLAIN = 'ExponentPushToken[plain]';
const text = { title: 't', body: 'b' };
const data = { kind: 'lesson_ring_call', ringId: 'r-1', lessonId: 'l-1', studentId: 's-1' };

describe('loudFields', () => {
  it('the lesson ring: high priority, a 30 s ttl, no buttons; its channel only on a ring phone', () => {
    expect(loudFields('lesson_ring_call', true)).toEqual({
      priority: 'high',
      channelId: 'lesson_ring',
      ttl: 30,
    });
    expect(loudFields('lesson_ring_call', false)).toEqual({ priority: 'high', ttl: 30 });
  });

  it('the attend pair keep their buttons, and no ttl', () => {
    expect(loudFields('lesson_attend_ask', true)).toEqual({ categoryId: 'lesson_attend' });
    expect(loudFields('lesson_attend_ring', true)).toEqual({
      categoryId: 'lesson_attend',
      priority: 'high',
      channelId: 'lesson_ring',
    });
  });

  it('a quiet kind, an unknown kind and no kind add nothing', () => {
    for (const kind of ['payment_due', 'not_a_kind', undefined]) expect(loudFields(kind, true)).toEqual({});
  });
});

describe('expoMessages: the lesson ring', () => {
  it('lesson_ring on the phone that has it, default elsewhere; never the attend buttons', () => {
    const [ring, plain] = expoMessages({ tokens: [RING, PLAIN], text, data, ringTokens: [RING] });
    expect(ring).toEqual({
      to: RING,
      ...text,
      data,
      sound: 'default',
      channelId: 'lesson_ring',
      priority: 'high',
      ttl: 30,
    });
    expect(plain).toMatchObject({ to: PLAIN, channelId: 'default', priority: 'high', ttl: 30 });
    expect(plain?.categoryId).toBeUndefined();
  });
});
