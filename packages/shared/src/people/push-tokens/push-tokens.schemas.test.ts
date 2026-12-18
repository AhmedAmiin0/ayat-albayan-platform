import { describe, expect, it } from 'vitest';
import { devicePushTokenSchema, pushTokenBodySchema, pushTokenSchema } from './push-tokens.schemas';

const A = 'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]';

describe('push token format (R-MOB-01)', () => {
  it.each([A, 'ExpoPushToken[xxxx-yyyy_zz]'])('accepts %s', (token) => {
    expect(pushTokenSchema.safeParse(token).success).toBe(true);
  });

  it.each([
    '',
    'abc',
    'ExponentPushToken[]',
    'ExponentPushToken[a b]',
    `${A} `,
    'fcm:ExponentPushToken[a]',
  ])('rejects %j', (token) => {
    expect(pushTokenSchema.safeParse(token).success).toBe(false);
  });
});

describe('the FCM / APNs token behind the Expo token (devicePushToken)', () => {
  it('is optional: an older app sends none', () => {
    expect(pushTokenBodySchema.parse({ token: A })).toEqual({ token: A });
  });

  it('is kept when sent, up to 4096 characters', () => {
    const devicePushToken = 'f'.repeat(4096);
    const body = { token: A, devicePushToken };
    expect(pushTokenBodySchema.parse(body)).toEqual(body);
  });

  it.each([
    ['empty', ''],
    ['4097 characters', 'f'.repeat(4097)],
    ['not a string', { endpoint: 'https://push.example' }],
  ])('rejects one %s', (_case, devicePushToken) => {
    expect(devicePushTokenSchema.safeParse(devicePushToken).success).toBe(false);
    expect(pushTokenBodySchema.safeParse({ token: A, devicePushToken }).success).toBe(false);
  });
});
