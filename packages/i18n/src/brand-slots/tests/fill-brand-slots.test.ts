import { describe, expect, it } from 'vitest';
import { fillBrandSlots } from '../fill-brand-slots';
import type { BrandNames } from '../brand-slots.types';

const NAMES: BrandNames = {
  academyName: 'معهد النور',
  academyShort: 'النور',
  academyShortAr: 'النور',
  academyShortEn: 'Al Noor',
  familyHost: 'family.example.com',
  staffHost: 'staff.example.com',
};

const fillOne = (text: string, names: BrandNames = NAMES): string[] =>
  Object.values(fillBrandSlots({ text }, names));

describe('fillBrandSlots', () => {
  it.each(Object.entries(NAMES))('fills {%s}', (slot: string, name: string) => {
    expect(fillOne(`< {${slot}} >`)).toEqual([`< ${name} >`]);
  });

  it('fills every slot of a text, also one that comes twice', () => {
    expect(fillOne('{academyShortAr} / {academyShortEn} / {academyShortAr}')).toEqual([
      'النور / Al Noor / النور',
    ]);
  });

  it('keeps the keys and fills each text on its own', () => {
    const texts = { 'app.name': '{academyName}', 'nav.leads': 'العملاء', 'app.empty': '' };
    expect(fillBrandSlots(texts, NAMES)).toEqual({
      'app.name': 'معهد النور',
      'nav.leads': 'العملاء',
      'app.empty': '',
    });
  });

  it.each(['{n} من {total}', '{{1}}', '{academy}', '{academyname}', '{toString}', 'academyName'])(
    'leaves %s as it is',
    (text) => {
      expect(fillOne(text)).toEqual([text]);
    },
  );

  it('takes a name literally, whatever signs it holds', () => {
    const odd = { ...NAMES, academyName: '$& "<b>" {familyHost}' };
    expect(fillOne('{academyName}', odd)).toEqual(['$& "<b>" {familyHost}']);
  });

  it('does not change the texts it is given', () => {
    const texts = Object.freeze({ 'app.name': '{academyName}' });
    fillBrandSlots(texts, NAMES);
    expect(texts).toEqual({ 'app.name': '{academyName}' });
  });
});
