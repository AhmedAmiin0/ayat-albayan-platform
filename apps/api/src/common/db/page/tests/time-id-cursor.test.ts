import { describe, expect, it } from 'vitest';
import { cursorOf, parseCursor } from '@/common/db/page/time-id-cursor';

const AT = '2026-12-30T08:00:00.123456+00:00';
const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';

describe('the time and id cursor', () => {
  it('reads back what it wrote', () => {
    expect(parseCursor(cursorOf({ at: AT, id: ID }))).toEqual({ at: AT, id: ID });
  });

  it('is 400 invalid_cursor for anything this API did not write', () => {
    expect(() => parseCursor('not-a-cursor')).toThrow(/invalid_cursor|Bad Request/);
    expect(() => parseCursor(Buffer.from(`${AT}|x`).toString('base64url'))).toThrow();
  });
});
