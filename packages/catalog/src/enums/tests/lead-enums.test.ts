import { describe, expect, expectTypeOf, it } from 'vitest';
import type { z } from 'zod';
import { LEAD_STATUSES, leadStatusSchema, type LeadStatus } from '..';

describe('lead status schema', () => {
  it('accepts each member of its tuple and nothing else', () => {
    expect(leadStatusSchema.options).toEqual([...LEAD_STATUSES]);
    expect(leadStatusSchema.safeParse('won').success).toBe(false);
  });

  it('gives the same type as the tuple', () => {
    expectTypeOf<z.infer<typeof leadStatusSchema>>().toEqualTypeOf<LeadStatus>();
  });
});
