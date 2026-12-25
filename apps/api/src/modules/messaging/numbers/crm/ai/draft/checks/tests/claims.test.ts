import { describe, expect, it } from 'vitest';
import { unbackedClaim } from '@/modules/messaging/numbers/crm/ai/draft/checks/claims';

const SOURCE = 'الباقة الشهرية ٢٠٠ ريال وفيها 8 حلقات. الحلقة التجريبية مجانية.';

describe('unbackedClaim: no amount or promise that a used text does not hold word for word', () => {
  it('a number of the text passes, written in either digits', () => {
    expect(unbackedClaim('الباقة 200 ريال وفيها ٨ حلقات', [SOURCE])).toBe(false);
    expect(unbackedClaim('الحلقة التجريبية مجانية', [SOURCE])).toBe(false);
  });

  it('a number that is not in the texts drops the draft, Arabic or Latin digits', () => {
    expect(unbackedClaim('الباقة 150 ريال', [SOURCE])).toBe(true);
    expect(unbackedClaim('الباقة ١٥٠ ريال', [SOURCE])).toBe(true);
    expect(unbackedClaim('خصم 20 بالمئة', [SOURCE])).toBe(true);
  });

  it('a part of a longer number is not that number', () => {
    expect(unbackedClaim('الباقة 20', [SOURCE])).toBe(true);
    expect(unbackedClaim('1,200 or 1.5', ['1,200 and 1.5'])).toBe(false);
  });

  it('a promise or a currency the texts do not name drops it', () => {
    expect(unbackedClaim('نضمن لكم الحفظ', [SOURCE])).toBe(true);
    expect(unbackedClaim('we guarantee results', [SOURCE])).toBe(true);
    expect(unbackedClaim('السعر بالدولار', [SOURCE])).toBe(true);
    expect(unbackedClaim('you get a discount', [SOURCE])).toBe(true);
    expect(unbackedClaim('it is free', ['the trial is free'])).toBe(false);
  });

  it('no texts at all back nothing', () => {
    expect(unbackedClaim('نعم، لدينا معلمات', [])).toBe(false);
    expect(unbackedClaim('الباقة 200', [])).toBe(true);
  });
});
