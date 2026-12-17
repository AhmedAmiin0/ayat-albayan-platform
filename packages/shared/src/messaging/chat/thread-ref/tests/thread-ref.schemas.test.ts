import { describe, expect, it } from 'vitest';
import { threadKeySchema, threadRefSchema } from '../thread-ref.schemas';

const REF = `t_${'a1B2_-'.repeat(7)}x`;

describe('thread ref', () => {
  it('accepts t_ and 43 base64url characters only', () => {
    expect(threadRefSchema.safeParse(REF).success).toBe(true);
    expect(threadRefSchema.safeParse(REF.slice(0, -1)).success).toBe(false);
    expect(threadRefSchema.safeParse(`${REF.slice(0, -1)}+`).success).toBe(false);
    expect(threadRefSchema.safeParse('+201001234567').success).toBe(false);
  });

  it('keys a chat by a ref as is, and by a phone as E.164', () => {
    expect(threadKeySchema.parse(REF)).toBe(REF);
    expect(threadKeySchema.parse('+201001234567')).toBe('+201001234567');
    expect(threadKeySchema.safeParse('hello').success).toBe(false);
  });
});
