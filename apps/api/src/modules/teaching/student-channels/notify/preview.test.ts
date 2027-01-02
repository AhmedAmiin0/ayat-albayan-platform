import { describe, expect, it } from 'vitest';
import { previewOf } from './preview';

describe('a channel message in a push or bell row', () => {
  it('its text (80 characters at most), else what it carries', () => {
    expect(previewOf({ body: 'x'.repeat(100) })).toBe('x'.repeat(80));
    expect(previewOf({ body: '', kind: 'photo' })).toBe('صورة');
    expect(previewOf({ body: '', kind: 'voice' })).toBe('رسالة صوتية');
    expect(previewOf({ body: 'تعليق', kind: 'pdf' })).toBe('تعليق');
  });
});

describe('a preview cut at the limit (code points, finding 3)', () => {
  it('an emoji on the boundary is never split into a lone surrogate', () => {
    const shown = previewOf({ body: `${'ب'.repeat(79)}😀 وبعد` });
    expect(shown).toBe(`${'ب'.repeat(79)}😀`);
  });
});

// Synthetic numbers only (the repo is public).
describe('a number at the limit goes whole: no piece of it is left to read', () => {
  const upTo = (length: number) => `${'ب'.repeat(length - 1)} `;

  it.each([
    { how: 'few digits before the cut', start: upTo(76), typed: '01000000123' },
    { how: 'its plus alone before the cut', start: upTo(79), typed: '+201000000123' },
    { how: 'spaced Arabic digits', start: upTo(75), typed: '٠١٠ ٠٠٠٠ ٠١٢٣' },
  ])('$how', ({ start, typed }) => {
    expect(previewOf({ body: `${start}${typed} شكرًا` })).toBe(start);
  });

  it('a number that ends at the limit stays, as does one before it', () => {
    const body = `01000000123 ${upTo(57)}01000000123`;
    expect(previewOf({ body: `${body} شكرًا` })).toBe(body);
  });

  it('a date and a price at the limit are cut like any text', () => {
    expect(previewOf({ body: `${upTo(72)}16/12/2026 مساءً` })).toBe(`${upTo(72)}16/12/20`);
  });

  it('a text that is one long spaced number says what it is', () => {
    const body = '0   -   .   -   '.repeat(8);
    expect(previewOf({ body })).toBe('رسالة');
  });
});
