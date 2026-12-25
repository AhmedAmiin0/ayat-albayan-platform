import { describe, expect, it } from 'vitest';
import { handOverReason } from '@/modules/messaging/numbers/crm/ai/draft/checks/hand-over';

const client = (text: string) => ({ from: 'client' as const, text });
const academy = (text: string) => ({ from: 'academy' as const, text });

describe('handOverReason: when a person replies instead of a draft (docs/77 §8)', () => {
  it.each([
    ['أريد التحدث مع موظف من فضلكم', 'asks_for_person'],
    ['can I talk to a real person?', 'asks_for_person'],
    ['كيف أدفع الاشتراك؟', 'payment'],
    ['أرسلوا لي الفاتورة', 'payment'],
    ['أريد إلغاء الاشتراك', 'cancel'],
    ['please refund me', 'cancel'],
    ['عندي شكوى من الحلقة الأخيرة', 'complaint'],
    ['ابني مريض اليوم', 'child_welfare'],
    ['ابنتي تتعرض للتنمر', 'child_welfare'],
    ['my son has a behaviour problem', 'child_welfare'],
  ])('«%s» → %s', (text, reason) => {
    expect(handOverReason([client(text)])).toBe(reason);
  });

  it('an ordinary question gets a draft', () => {
    expect(handOverReason([client('هل عندكم معلمات للبنات؟')])).toBeNull();
  });

  it('reads the client words after the academy last wrote, not older ones', () => {
    const turns = [client('أريد إلغاء الاشتراك'), academy('تم'), client('متى الحلقة القادمة؟')];
    expect(handOverReason(turns)).toBeNull();
    expect(handOverReason([client('متى؟'), client('وكيف أدفع؟')])).toBe('payment');
  });

  it("a child's health anywhere in what would be sent hands over, even before the last reply", () => {
    const turns = [client('ابني مريض في المستشفى'), academy('شفاه الله'), client('كم الرسوم؟')];
    expect(handOverReason(turns)).toBe('child_welfare');
  });

  it('the academy writing last leaves nothing to hand over', () => {
    expect(handOverReason([client('إلغاء'), academy('مرحبا')])).toBeNull();
    expect(handOverReason([])).toBeNull();
  });

  it('the first matching reason in a fixed order wins', () => {
    expect(handOverReason([client('أريد موظفًا لأدفع')])).toBe('asks_for_person');
  });
});
