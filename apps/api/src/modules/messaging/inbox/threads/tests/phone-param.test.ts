import { ParseUUIDPipe } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { invalidUuid, phoneText } from '@/modules/messaging/inbox/threads/phone-param';

describe('invalidUuid (a bad id param)', () => {
  it('answers exactly what ParseUUIDPipe answered', async () => {
    const pipe = new ParseUUIDPipe();
    const old = await pipe.transform('x', { type: 'param' }).catch((e: unknown) => e);
    const now = invalidUuid();
    expect(now.getStatus()).toBe(400);
    expect(old).toMatchObject({ response: now.getResponse() });
  });
});

describe('phoneText', () => {
  it('reads the :phone segment as text and leaves the E.164 check to phoneParam', () => {
    expect(phoneText.parse('not-a-phone')).toBe('not-a-phone');
    expect(phoneText.safeParse(undefined).success).toBe(false);
  });
});
