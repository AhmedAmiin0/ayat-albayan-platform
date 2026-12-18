import { describe, expect, it } from 'vitest';
import { expoMessages } from './expo-push';

// docs/76 §5: a ring names lesson_ring only on a phone that created it; both carry the buttons.

const RING = 'ExponentPushToken[ring]';
const PLAIN = 'ExponentPushToken[plain]';
const text = { title: 't', body: 'b' };
const send = (kind: string) =>
  expoMessages({ tokens: [RING, PLAIN], text, data: { kind, lessonId: 'l-1' }, ringTokens: [RING] });

describe('expoMessages: the attendance ask and ring', () => {
  it('a ring: lesson_ring on the phone that has it, default elsewhere; buttons and high priority', () => {
    const [ring, plain] = send('lesson_attend_ring');
    expect(ring).toMatchObject({ to: RING, channelId: 'lesson_ring', categoryId: 'lesson_attend', priority: 'high' });
    expect(plain).toMatchObject({ to: PLAIN, channelId: 'default', categoryId: 'lesson_attend', priority: 'high' });
  });

  it('the ask: the default channel everywhere, with the buttons', () => {
    for (const message of send('lesson_attend_ask')) {
      expect(message).toMatchObject({ channelId: 'default', categoryId: 'lesson_attend' });
      expect(message.priority).toBeUndefined();
    }
  });

  it('any other kind on a ring phone: unchanged, no category, the default channel', () => {
    for (const message of send('payment_due')) {
      expect(message).toEqual({ to: message.to, ...text, data: { kind: 'payment_due', lessonId: 'l-1' }, sound: 'default', channelId: 'default' });
    }
  });

  it('a device that never reported the channel never gets lesson_ring', () => {
    const messages = expoMessages({ tokens: [PLAIN], text, data: { kind: 'lesson_attend_ring' } });
    expect(messages.map((m) => m.channelId)).toEqual(['default']);
  });
});
