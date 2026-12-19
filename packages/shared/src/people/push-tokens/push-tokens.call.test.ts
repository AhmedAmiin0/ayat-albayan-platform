import { describe, expect, it } from 'vitest';
import { pushTokenBodySchema } from './push-tokens.schemas';

const token = 'ExponentPushToken[abc123]';

describe('push token capabilities (docs/79 §3)', () => {
  it('reads the call screen and full-screen flags a new app build reports', () => {
    const body = pushTokenBodySchema.parse({ token, callScreen: true, fullScreenOk: false });
    expect(body).toMatchObject({ callScreen: true, fullScreenOk: false });
  });

  it('leaves both out for an old build, and refuses a non-boolean', () => {
    expect(pushTokenBodySchema.parse({ token })).toEqual({ token });
    expect(pushTokenBodySchema.safeParse({ token, callScreen: 'yes' }).success).toBe(false);
  });
});
