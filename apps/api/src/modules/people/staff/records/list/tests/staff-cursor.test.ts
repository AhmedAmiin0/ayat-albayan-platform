import { describe, expect, it } from 'vitest';
import { cursorOf, parseCursor } from '@/modules/people/staff/records/list/staff-cursor';
import { ID } from '@/modules/people/staff/records/tests/staff-records.rows';

const encoded = (text: string): string => Buffer.from(text).toString('base64url');

describe('the cursor of the staff list', () => {
  it('gives back the name and id it was made of, whatever stands in the name', () => {
    for (const name_key of ['هدي سمير', 'a|b\n"c"', '']) {
      const keyset = { name_key, id: ID.member };
      expect(parseCursor(cursorOf(keyset))).toEqual(keyset);
    }
  });

  it.each(['not a cursor', '***', encoded('هدي'), encoded(`${ID.member.slice(1)}x`)])(
    'refuses %s with 400 invalid_cursor',
    (text) => {
      expect(() => parseCursor(text)).toThrow('invalid_cursor');
    },
  );
});
