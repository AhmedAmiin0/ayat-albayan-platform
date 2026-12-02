import { describe, expect, it } from 'vitest';
import { staffTreeSchema } from './staff-tree.schemas';

describe('staffTreeSchema', () => {
  it('names the three trees of the staff apps', () => {
    expect(staffTreeSchema.options).toEqual(['admin', 'teacher', 'sales']);
  });

  it('refuses a role that has no tree of its own', () => {
    expect(staffTreeSchema.safeParse('assistant').success).toBe(false);
  });
});
