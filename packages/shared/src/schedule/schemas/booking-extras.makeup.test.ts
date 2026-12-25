import { describe, expect, it } from 'vitest';
import { makeupNames } from '../../messaging/lesson/booking-confirmation';

describe('makeupNames: {{1}} of the confirmation', () => {
  it('Arabic: «تعويضية لـسهيلة ومريم»', () => {
    expect(makeupNames(['سهيلة'])).toBe('تعويضية لـسهيلة');
    expect(makeupNames(['سهيلة', 'مريم'])).toBe('تعويضية لـسهيلة ومريم');
  });

  it('a name with the article «ال» takes «لل», not «لـال»', () => {
    expect(makeupNames(['الزهراء'])).toBe('تعويضية للزهراء');
    expect(makeupNames(['العنود', 'مريم'])).toBe('تعويضية للعنود ومريم');
  });
  it('English for an English screen', () => {
    expect(makeupNames(['Suhaila'], 'en')).toBe('makeup for Suhaila');
  });
});
