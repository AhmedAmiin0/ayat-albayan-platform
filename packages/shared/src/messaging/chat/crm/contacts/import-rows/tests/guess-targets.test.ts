import { describe, expect, it } from 'vitest';
import { guessTargets } from '..';

const CITY = { id: 'f1000000-0000-4000-8000-000000000001', name: 'المدينة' };
const SOURCE = { id: 'f1000000-0000-4000-8000-000000000002', name: 'Lead Source' };
const kinds = (header: string[], fields = [CITY, SOURCE]) =>
  guessTargets(header, fields).map((t) => (t.kind === 'field' ? `field:${t.field_id}` : t.kind));

describe('guessTargets: Arabic and English headers', () => {
  it('reads the Arabic headers', () => {
    expect(kinds(['الاسم', 'رقم الجوال', 'انستغرام', 'فيسبوك', 'الوسوم', 'ملاحظات'])).toEqual([
      'name',
      'phone',
      'instagram',
      'messenger',
      'tags',
      'note',
    ]);
  });

  it('reads the English headers whatever their case', () => {
    expect(
      kinds(['Full Name', 'PHONE number', 'instagram', 'Messenger', 'Labels', 'notes']),
    ).toEqual(['name', 'phone', 'instagram', 'messenger', 'tags', 'note']);
  });

  it.each([
    ['Mobile', 'phone'],
    ['WhatsApp', 'phone'],
    ['واتساب', 'phone'],
    ['رقم', 'phone'],
    ['الجوال', 'phone'],
    ['إنستغرام', 'instagram'],
    ['حساب انستغرام', 'instagram'],
    ['Facebook', 'messenger'],
    ['tags', 'tags'],
    ['اسم الطالب', 'name'],
    ['ملاحظة', 'note'],
  ])('reads %j as %s', (header, kind) => {
    expect(kinds([header])).toEqual([kind]);
  });

  it('prefers a handle channel over a phone or a name in the same header', () => {
    expect(kinds(['Instagram name'])).toEqual(['instagram']);
    expect(kinds(['رقم واتساب'])).toEqual(['phone']);
  });
});

describe('guessTargets: custom fields and the rest', () => {
  it('matches a custom field by its name, ignoring case, spaces and letter variants', () => {
    expect(kinds([' المدينه ', 'lead  source', 'LEADSOURCE'])).toEqual([
      `field:${CITY.id}`,
      `field:${SOURCE.id}`,
      `field:${SOURCE.id}`,
    ]);
  });

  it('lets a custom field win over a built-in name', () => {
    const note = { id: 'f1000000-0000-4000-8000-000000000003', name: 'ملاحظات' };
    expect(kinds(['ملاحظات'], [note])).toEqual([`field:${note.id}`]);
  });

  it('guesses each built-in target once; the second column is ignored', () => {
    expect(kinds(['الجوال', 'رقم الواتساب', 'الاسم', 'Name'])).toEqual([
      'phone',
      'ignore',
      'name',
      'ignore',
    ]);
  });

  it('ignores what it does not know, a blank header and a word only inside another', () => {
    expect(kinds(['Stage', '', 'username2', 'Remarks'])).toEqual([
      'ignore',
      'ignore',
      'ignore',
      'ignore',
    ]);
  });

  it('returns nothing for no columns', () => {
    expect(guessTargets([], [])).toEqual([]);
  });
});
