import { settingDef, type SettingKey } from '@ab/settings';
import { describe, expect, it } from 'vitest';
import { fieldValue } from './field-value';

const value = (key: SettingKey, form: Record<string, string | boolean>): unknown =>
  fieldValue(settingDef(key), { form, field: 'f' });

describe('fieldValue', () => {
  it('reads each kind of field as the API expects it', () => {
    expect(value('booking_horizon_weeks', { f: ' 5 ' })).toBe(5);
    expect(value('booking_horizon_weeks', { f: '' })).toBeNaN();
    expect(value('teachers_always_available', { f: true })).toBe(true);
    expect(value('teachers_always_available', { f: 'yes' })).toBe(false);
    expect(value('follow_up_hours', { f: '24، 72 6' })).toEqual([24, 72, 6]);
    expect(value('feedback_mode', { f: 'link' })).toBe('link');
    expect(value('feedback_mode', {})).toBe('');
  });

  it('gives null for a nullable number that is off, and its number when on', () => {
    expect(value('late_cancel_hours', { f: '12', fOn: false })).toBeNull();
    expect(value('late_cancel_hours', { f: '12', fOn: true })).toBe(12);
  });

  it('turns a typed phone into E.164 and keeps an unreadable one as typed', () => {
    expect(value('academy_whatsapp_e164', { f: '+44 7700 900123' })).toBe('+447700900123');
    expect(value('academy_whatsapp_e164', { f: 'abc' })).toBe('abc');
  });

  it('keeps only the filled boxes of a json setting', () => {
    expect(value('academy_contact', { 'f.site': ' a.org ', 'f.email': '' })).toEqual({
      site: 'a.org',
    });
  });
});
