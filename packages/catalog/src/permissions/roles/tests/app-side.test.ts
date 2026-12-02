import { describe, expect, it } from 'vitest';
import { appSideSchema } from '../roles.schemas';

describe('appSideSchema', () => {
  it('names the two sides a screen, a sign-in or a room serves: the family and the staff', () => {
    expect(appSideSchema.options).toEqual(['family', 'staff']);
  });

  it('refuses any other side', () => {
    expect(appSideSchema.safeParse('guest').success).toBe(false);
  });
});
