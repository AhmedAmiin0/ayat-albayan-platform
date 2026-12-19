import { describe, expect, it } from 'vitest';
import { cancelMessages } from './expo-kinds';
import { expoMessages } from './expo-push';

// docs/79 §3, §5: the call is data-only only on a phone with the call screen (silence elsewhere);
// every other phone gets a loud visible push, on lesson_ring where the phone created it.

const CALL = 'ExponentPushToken[call]';
const RING = 'ExponentPushToken[ring]';
const PLAIN = 'ExponentPushToken[plain]';
const RING_ID = '00000000-0000-4000-8000-0000000000e1';
const text = { title: 'أبرار يرنّ عليك', body: 'الحلقة جارية الآن.' };
const data = { kind: 'lesson_call', ringId: RING_ID, token: 'secret', ringSeconds: '30' };
const batch = (over: Partial<Parameters<typeof expoMessages>[0]> = {}) =>
  expoMessages({
    tokens: [CALL, RING, PLAIN],
    text,
    data,
    ringTokens: [RING, CALL],
    callTokens: [CALL],
    ...over,
  });

describe('expoMessages: the lesson call', () => {
  it('a call-screen phone gets the data only: no title, body, sound or channel; high, ttl', () => {
    const [call] = batch();
    expect(call).toEqual({ to: CALL, data, priority: 'high', ttl: 30 });
  });

  it('a phone with the ring channel gets the visible call on lesson_ring, loud', () => {
    const [, ring] = batch();
    expect(ring).toEqual({
      to: RING,
      ...text,
      data,
      sound: 'default',
      channelId: 'lesson_ring',
      priority: 'high',
    });
  });

  it('any other phone gets the visible call on default, loud', () => {
    const [, , plain] = batch();
    expect(plain).toMatchObject({ to: PLAIN, ...text, channelId: 'default', priority: 'high' });
    expect(plain?.categoryId).toBeUndefined();
  });

  it('without call tokens nobody gets a data-only push (it would be silent)', () => {
    const messages = batch({ callTokens: undefined });
    expect(messages.every((m) => m.title === text.title && m.sound === 'default')).toBe(true);
  });

  it('a ttl outside the ring range falls back to the default ring', () => {
    const [call] = batch({ data: { ...data, ringSeconds: 'x' } });
    expect(call?.ttl).toBe(30);
  });

  it('the missed call is a plain visible push, never data-only', () => {
    const [call] = batch({ data: { kind: 'lesson_call_missed', ringId: RING_ID } });
    expect(call).toMatchObject({ to: CALL, ...text, channelId: 'default' });
    expect(call?.priority).toBeUndefined();
  });
});

describe('cancelMessages', () => {
  it('a data-only cancel per phone, high priority, a short ttl', () => {
    expect(cancelMessages([CALL, RING], RING_ID)).toEqual(
      [CALL, RING].map((to) => ({
        to,
        data: { kind: 'lesson_call_cancel', ringId: RING_ID },
        priority: 'high',
        ttl: 60,
      })),
    );
  });
});
