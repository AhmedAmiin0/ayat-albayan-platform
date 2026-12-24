import { expect, it } from 'vitest';
import { phoneTail } from '@/common/rules/phone-mask';

// Invented number (+1 555 range): no real phone.
it('shows the last two digits of a number and nothing else', () => {
  expect(phoneTail('+15550000099')).toBe('••••99');
});
