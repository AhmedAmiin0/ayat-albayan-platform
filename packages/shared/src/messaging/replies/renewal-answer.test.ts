import { describe, expect, it } from 'vitest';
import { renewalAnswer } from './renewal-answer';

describe('renewalAnswer: what a family says to a renewal message', () => {
  it.each([
    'لا',
    'لأ',
    'لا شكرًا',
    'لا نريد التجديد',
    'لا نرغب في التجديد',
    'لا أريد',
    'لا أرغب',
    'لن نكمل معكم',
    'لن نجدد هذا الشهر',
    'لن أكمل',
    'لن أجدد',
    'سنتوقف الآن',
    'مش هنكمل',
    'مش هنجدد دلوقتي',
  ])('«%s» → no', (text) => {
    expect(renewalAnswer(text)).toBe('no');
  });

  it.each([
    'حولت',
    'حوّلنا المبلغ أمس',
    'تم التحويل',
    'تم الدفع والحمد لله',
    'تم السداد',
    'دفعت',
    'دفعنا بالفعل',
    'سددت',
    'سددنا الاشتراك',
    'هذا إيصال',
    'أرسلت الإيصال',
  ])('«%s» → paid', (text) => {
    expect(renewalAnswer(text)).toBe('paid');
  });

  it.each([
    'نعم',
    'موافقة',
    'كم السعر',
    'كيف ندفع',
    'سأحول غدًا',
    'لا مشكلة، أرسلوا الرابط',
    'هل يمكن الدفع بالتحويل؟',
    '',
    '👍',
  ])('«%s» → null, so the link goes', (text) => {
    expect(renewalAnswer(text)).toBeNull();
  });

  it('whole words only: a word that holds one of them is another word', () => {
    expect(renewalAnswer('تحولت الحلقة')).toBeNull();
    expect(renewalAnswer('لازم نعرف السعر')).toBeNull();
  });

  it('a payment wins over a no in the same text, because a person must look', () => {
    expect(renewalAnswer('لا نريد رابطًا، تم التحويل')).toBe('paid');
  });
});
