import { describe, expect, it } from 'vitest';
import { teacherName, teacherPreview } from '@/modules/messaging/numbers/crm/inbox/access';

describe('a name in the inbox, as a teacher reads it', () => {
  it('a name with a number behind it keeps the name', () => {
    expect(teacherName('أم ياسمين +966 50 123 4567')).toBe('أم ياسمين •••');
  });

  it('a name that is only a number is no name, also with direction marks around it', () => {
    expect(teacherName('\u202A+966 50 123 4567\u202C')).toBeNull();
    expect(teacherName('0501/234/567')).toBeNull();
  });
});

describe('a preview in the inbox, as a teacher reads it', () => {
  it('a number copied with invisible marks, or cut by dots, is masked', () => {
    expect(teacherPreview('رقمي 0501\u200F234\u200F567')).toBe('رقمي •••');
    expect(teacherPreview('رقمي 050.123.4567')).toBe('رقمي •••');
  });

  it('a day, a list of prices and a link without a number stay as written', () => {
    const text = 'يوم 2026-12-16 الساعة 10:30، الأسعار 150 - 200 - 250';
    expect(teacherPreview(text)).toBe(text);
    const link = 'https://example.com/lessons/1234567';
    expect(teacherPreview(link)).toBe(link);
  });
});
