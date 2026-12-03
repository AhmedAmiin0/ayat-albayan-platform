import { describe, expect, it } from 'vitest';
import { ASSISTANT_DETAIL_TABS, assistantDetailTabSchema } from './detail-tab.schemas';

describe('assistantDetailTabSchema', () => {
  it('lists terms first, then commissions and statements', () => {
    expect(ASSISTANT_DETAIL_TABS).toEqual(['terms', 'commissions', 'statements']);
  });

  it('accepts each tab and rejects any other value', () => {
    expect(assistantDetailTabSchema.parse('commissions')).toBe('commissions');
    expect(assistantDetailTabSchema.safeParse('list').success).toBe(false);
  });
});
