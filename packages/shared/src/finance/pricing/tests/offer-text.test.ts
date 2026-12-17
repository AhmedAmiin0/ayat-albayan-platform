import { describe, expect, it } from 'vitest';
import ar from '../../../../i18n/ar.json' with { type: 'json' };
import { formatAmount, offerText, quote, type QuoteOptions, PRICE_TABLE_V1 } from '@ab/money';

const base = {
  duration: 45,
  country: 'SA',
  students: 1,
  discount: 0,
} satisfies Partial<QuoteOptions>;

describe('offerText (docs/08 §3, site WhatsApp copy)', () => {
  it('greeting + package on the first line, then students, total and the trial note', () => {
    const text = offerText(
      quote({ table: PRICE_TABLE_V1, ...base, tier: 'starter', students: 2 }),
      ar.pricing,
    );
    expect(text.split('\n')).toEqual([
      'السلام عليكم، الباقة المقترحة لك: الباقة الأساسية (8 حلقات - 45 دقيقة للحلقة)',
      'عدد الطلاب: 2',
      'الإجمالي: 240\u00A0ر.س',
      'جميع الباقات تبدأ بجلسة تجريبية مجانية بالكامل — جرّب أولاً ثم قرّر.',
    ]);
  });

  it('adds the discount and the after-discount total when there is one', () => {
    const q = quote({
      table: PRICE_TABLE_V1,
      ...base,
      tier: 'standard',
      country: 'KW',
      students: 3,
      discount: 10,
    });
    const lines = offerText(q, ar.pricing).split('\n');
    expect(lines.slice(2, 5)).toEqual([
      'الإجمالي: 54\u00A0د.ك',
      'الخصم: 10%',
      'الإجمالي بعد الخصم: 49\u00A0د.ك',
    ]);
  });

  it('custom counts, weekly duration and USD with thousands separators', () => {
    const custom = quote({
      table: PRICE_TABLE_V1,
      ...base,
      count: 60,
      duration: 60,
      country: 'EG',
      usdRate: 1,
      students: 2,
    });
    const lines = offerText(custom, ar.pricing).split('\n');
    expect(lines[0]).toBe(
      'السلام عليكم، الباقة المقترحة لك: باقة مخصّصة (60 حلقة - 60 دقيقة للحلقة)',
    );
    expect(lines[2]).toBe('الإجمالي: 2,122\u00A0$');
    const weekly = offerText(
      quote({ table: PRICE_TABLE_V1, ...base, tier: 'weekly', duration: 90 }),
      ar.pricing,
    ).split('\n');
    expect(weekly[0]).toContain('باقة الحلقة الأسبوعية (4 حلقات - 90 دقيقة للحلقة)');
  });

  it('a free-field discount is written as entered', () => {
    const q = quote({ table: PRICE_TABLE_V1, ...base, tier: 'starter', discount: 12.5 });
    expect(offerText(q, ar.pricing).split('\n').slice(3, 5)).toEqual([
      'الخصم: 12.5%',
      'الإجمالي بعد الخصم: 105\u00A0ر.س',
    ]);
  });

  it('formats amounts with Western digits and commas', () => {
    expect([5, 1061, 1234567].map(formatAmount)).toEqual(['5', '1,061', '1,234,567']);
  });

  it('a «مبلغ مخصص» total replaces the total and drops the discount lines', () => {
    const q = quote({
      table: PRICE_TABLE_V1,
      ...base,
      tier: 'standard',
      country: 'QA',
      discount: 10,
    });
    const lines = offerText(q, ar.pricing, 1500).split('\n');
    expect(lines.slice(1)).toEqual([
      'عدد الطلاب: 1',
      'الإجمالي: 1,500\u00A0ر.ق',
      'جميع الباقات تبدأ بجلسة تجريبية مجانية بالكامل — جرّب أولاً ثم قرّر.',
    ]);
    expect(lines[0]).toBe(offerText(q, ar.pricing).split('\n')[0]);
  });

  it('no override: the same text as before, discount lines and all', () => {
    const q = quote({ table: PRICE_TABLE_V1, ...base, tier: 'starter', discount: 5 });
    expect(offerText(q, ar.pricing, undefined)).toBe(offerText(q, ar.pricing));
    expect(offerText(q, ar.pricing).split('\n')).toHaveLength(6);
  });

  it('the bulk package says its count once, in its name', () => {
    const q = quote({
      table: PRICE_TABLE_V1,
      ...base,
      tier: 'bulk',
      duration: 30,
      country: 'EG',
      usdRate: 0.25,
    });
    const lines = offerText(q, ar.pricing).split('\n');
    expect(lines[0]).toBe('السلام عليكم، الباقة المقترحة لك: باقة الـ28 حلقة (30 دقيقة للحلقة)');
    expect(lines[2]).toMatch(/^الإجمالي: [\d,]+\u00A0\$$/);
  });
});
