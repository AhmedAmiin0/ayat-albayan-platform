import { describe, expect, it } from 'vitest';
import { maskContactPhone } from '../crm-contact-phone';

describe('maskContactPhone: the list mask of the Contacts board', () => {
  it('keeps the calling code, the first group and the last four digits', () => {
    expect(maskContactPhone('+966500000101')).toBe('+966 50 ••• 0101');
    expect(maskContactPhone('+966500000101')).not.toContain('000 0');
  });

  it('a number with no known grouping still shows only its last four digits', () => {
    expect(maskContactPhone('+99912345678')).toBe('••• 5678');
  });
});
