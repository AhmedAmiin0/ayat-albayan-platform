import { describe, expect, it } from 'vitest';
import { cancelRequestSchema, rescheduleScopeSchema } from '../scheduling';

describe('rescheduleScopeSchema (R-SCH-07)', () => {
  it('lists one occurrence and the rule from it on', () => {
    expect(rescheduleScopeSchema.options).toEqual(['one', 'rule']);
  });

  it('refuses any other scope', () => {
    expect(rescheduleScopeSchema.safeParse('series').success).toBe(false);
  });

  it('is the scope a cancel takes', () => {
    const body = { scope: 'week', by: 'admin', reason: 'سفر' };
    expect(cancelRequestSchema.safeParse(body).success).toBe(false);
    expect(cancelRequestSchema.shape.scope.options).toEqual(rescheduleScopeSchema.options);
  });
});
