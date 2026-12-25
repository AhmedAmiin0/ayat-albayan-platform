import { describe, expect, it } from 'vitest';
import ar from '../../../../i18n/ar.json' with { type: 'json' };
import en from '../../../../i18n/en.json' with { type: 'json' };

describe('days off have one name on the phone and on the website', () => {
  it.each([
    ['ar', ar.hr],
    ['en', en.hr],
  ])('the same page says the same (%s)', (_language, { phone, standIn }) => {
    expect(phone.lessons.leaveOf.replace('{teacher}', '{name}')).toBe(standIn.web.leaveOf);
    expect(phone.lessons.allDecided).toBe(standIn.web.allDecided);
  });

  it('no English line of the phone calls them «leave»', () => {
    expect(JSON.stringify(Object.values(en.hr.phone.lessons))).not.toMatch(/\bleaves?\b/i);
    expect(JSON.stringify(Object.values(en.hr.phone.papers))).not.toMatch(/\bleaves?\b/i);
  });
});
