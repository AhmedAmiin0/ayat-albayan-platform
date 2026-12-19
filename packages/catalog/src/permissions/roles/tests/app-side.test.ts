import { describe, expect, it } from 'vitest';
import { APP_SIDE_ROLES, appSideSchema } from '../roles.schemas';

describe('appSideSchema', () => {
  it('names the two sides a screen, a sign-in or a room serves: the family and the staff', () => {
    expect(appSideSchema.options).toEqual(['family', 'staff']);
  });

  it('refuses any other side', () => {
    expect(appSideSchema.safeParse('guest').success).toBe(false);
  });

  it('staff roles sign in to the staff app; guardians and students to the family app', () => {
    expect(APP_SIDE_ROLES).toEqual({
      staff: ['admin', 'teacher', 'assistant', 'sales'],
      family: ['guardian', 'student'],
    });
  });
});
