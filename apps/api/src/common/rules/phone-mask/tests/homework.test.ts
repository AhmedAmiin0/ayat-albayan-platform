import { describe, expect, it } from 'vitest';
import { maskPhones } from '@/common/rules/phone-mask';
import { hidden, stays } from './phone-texts';

describe('the lines of a homework or a result', () => {
  it('keep a range beside a mark or a percent', () => {
    stays(['سورة النبأ 1-40 10/10 ما شاء الله', 'مراجعة 582-604 9/10', '582 - 604 (9.5/10)']);
    stays(['البقرة 142-176 ✅ 10/10', '100% 142-150 البقرة', '95% 1-141', '50-60 10/10']);
    stays(['١٤٢-١٧٦ ١٠/١٠', '142-150 10/10\n160-170 9/10', '10/10 142-150 9/10 160-170']);
  });

  it('keep a range beside a day without its year', () => {
    stays([
      '27/12: 142-150\n28/12: 151-160',
      'واجب 27/12\n142-150 حفظ',
      '27/12 1-40',
      '27/12 25-145',
    ]);
    stays(['27/12 142-150\n28/12 151-160\n29/12 161-170', '142-150 (27/12)', '27/12/26 142-150']);
  });

  it('keep a range behind the number of its line', () => {
    stays(['1- 582-584 حفظ جديد\n2- 560-570 مراجعة', '1. 582-584\n2. 560-570', '3) 142 - 150']);
    stays(['1- 582-584 10/10\n2- 560-570 9/10', '1- 582-584\n10 آيات']);
  });

  it('keep how often a range is read', () => {
    stays(['كرر 582-584 ×5', '582-584 × 10 مرات', '582-584×3', '582-584 ×5\n560-570 ×3']);
  });

  it('keep a day beside its mark, and a page before its mark', () => {
    stays(['27/12 95/100\n28/12 90/100', '27/12 (95/100)', '95% 27/12 100%']);
    stays(['صفحة 582 10/10', '582 10/10\n583 9/10', '604 (95%) 10 100%']);
  });

  it('keep the number of a lesson before its full day', () => {
    stays([
      'الحصة 8 (27/12/2026)',
      'الحصة 8 - 27/12/2026',
      'الحصة 12 – 27/12/2026',
      '8 (2026-12-27)',
    ]);
    hidden(['100 - 27/12/2026', '08 - 27/12/2026', '99-27/12/2026', '8 - 7 - 6 - 27/12/2026']);
  });
});

describe('a number cut like such a line', () => {
  it('is hidden when a piece is no page, no mark and no day', () => {
    hidden(['605-650 9/10', '150-142 10/10', '042-150 10/10', '142-150 32/45', '142-176 45/40']);
    hidden([
      '612 10/10',
      '012 10/10',
      '0582 10/10',
      '142-1500 10/10',
      '27/13 142-150',
      '0142-150 27/12',
    ]);
  });

  it('is hidden without a blank between, or with one sign in all its pieces', () => {
    hidden(['142-150-10/10', '142-150/27/12', '142-150 27-12', '27.12 142-150', '142/150 10/10']);
    expect(maskPhones('1-582-584 حفظ')).toBe('••• حفظ');
  });

  it('is hidden when nothing vouches for its range', () => {
    hidden(['142-176 180-204', '142-176 180-204 10/10', '1- 142-176 180-204', '142-150 10']);
    hidden(['142-150 582 10/10', '5 123-456', '99- 123-456', '10/10 582', '582 27/12']);
    hidden(['582-584 ×500', '582-584 ×05', '582 ×584 ×5']);
  });

  it('is hidden when it is cut into pairs, also where they read as a day and pages', () => {
    hidden(['10/12 34-56', '34-56 10/12', '10/12 34 56', '10-12 34-56', '5/12 34-56']);
    hidden(['10/12 - 34-56', '34-56 - 10/12', '10/12\n\n34-56']);
  });
});
