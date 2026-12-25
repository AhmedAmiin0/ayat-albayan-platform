import { describe, expect, it } from 'vitest';
import { losesPhone } from '@/common/rules/phone-mask';

describe('losesPhone: an edit that would store the mask in place of a number', () => {
  it('the shown text sent back over a text that holds a number', () => {
    expect(losesPhone('اتصلوا على 0501234567', 'غدًا، اتصلوا على •••')).toBe(true);
    expect(losesPhone('https://wa.me/966501234567', 'https://wa.me/•••')).toBe(true);
  });

  it('is none of these: a number typed in full or taken out, a text that never had one', () => {
    expect(losesPhone('اتصلوا على 0501234567', 'اتصلوا على 0507654321')).toBe(false);
    expect(losesPhone('اتصلوا على 0501234567', 'اتصلوا غدًا')).toBe(false);
    expect(losesPhone('الدرس غدًا', 'الدرس غدًا •••')).toBe(false);
    expect(losesPhone('الدرس ••• غدًا', 'الدرس ••• اليوم')).toBe(false);
  });
});
