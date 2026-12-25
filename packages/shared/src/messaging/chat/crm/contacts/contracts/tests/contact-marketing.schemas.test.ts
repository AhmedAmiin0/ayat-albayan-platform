import { describe, expect, it } from 'vitest';
import { crmMarketingSetSchema, marketingStateSchema } from '../contact-marketing.schemas';

describe('marketing contracts', () => {
  it('a staff note is trimmed, and an empty one is no note', () => {
    expect(crmMarketingSetSchema.parse({ allowed: true, note: '  asked us  ' }).note).toBe(
      'asked us',
    );
    expect(crmMarketingSetSchema.safeParse({ allowed: true, note: '   ' }).success).toBe(false);
  });

  it('the state carries no name and no number, only the kind of source', () => {
    const state = { allowed: false, since: '2026-12-01T00:00:00.000Z', source: 'button' };
    expect(marketingStateSchema.parse(state)).toEqual(state);
    expect(marketingStateSchema.safeParse({ ...state, source: 'a person' }).success).toBe(false);
    expect(Object.keys(marketingStateSchema.shape).sort()).toEqual(['allowed', 'since', 'source']);
  });
});
