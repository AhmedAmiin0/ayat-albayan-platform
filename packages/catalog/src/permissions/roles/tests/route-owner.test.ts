import { describe, expect, it } from 'vitest';
import { routeOwnerSchema } from '../roles.schemas';

describe('routeOwnerSchema', () => {
  it('names the two route sets a shared screen or rule can call: the admin and sales', () => {
    expect(routeOwnerSchema.options).toEqual(['admin', 'sales']);
  });

  it('refuses a role with no routes of its own here', () => {
    expect(routeOwnerSchema.safeParse('teacher').success).toBe(false);
  });
});
