import { describe, expect, it } from 'vitest';
import {
  parseRuleBody,
  ruleBodySchema,
} from '@/modules/messaging/notification-rules/rules-inputs.schemas';

describe('ruleBodySchema', () => {
  it('reads a missing body as an empty patch', () => {
    expect(ruleBodySchema.parse(undefined)).toEqual({ success: true, data: {} });
    expect(ruleBodySchema.parse(null)).toEqual({ success: true, data: {} });
  });

  it('keeps a valid patch', () => {
    expect(ruleBodySchema.parse({ enabled: false })).toEqual({
      success: true,
      data: { enabled: false },
    });
  });

  it('never throws on a bad body: the writer answers 404 for the key before 422', () => {
    for (const body of ['x', 7, { nope: true }, { channels: [] }]) {
      expect(ruleBodySchema.parse(body).success).toBe(false);
    }
  });

  it('gives the same result as the writer parse', () => {
    expect(ruleBodySchema.parse({ enabled: 1 })).toEqual(parseRuleBody({ enabled: 1 }));
  });
});
