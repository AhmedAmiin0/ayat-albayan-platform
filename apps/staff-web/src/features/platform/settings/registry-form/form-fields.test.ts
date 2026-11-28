import { settingDef } from '@ab/settings';
import { describe, expect, it } from 'vitest';
import { scalarText, shapeFields } from './form-fields';

describe('form fields', () => {
  it('writes a scalar as text and gives null or an object no text', () => {
    expect(scalarText(5)).toBe('5');
    expect(scalarText('SAR')).toBe('SAR');
    expect(scalarText(false)).toBe('false');
    expect(scalarText(null)).toBe('');
    expect(scalarText({ site: 'x' })).toBe('');
  });

  it('spreads a json value over its shape and leaves the missing or bad ones blank', () => {
    const def = settingDef('academy_contact');
    if (def.type !== 'json') throw new Error('academy_contact is a json setting');
    expect(shapeFields('c', def, { site: 'a.org' })).toEqual({ 'c.site': 'a.org', 'c.email': '' });
    expect(shapeFields('c', def, null)).toEqual({ 'c.site': '', 'c.email': '' });
    expect(shapeFields('c', def, ['a.org'])).toEqual({ 'c.site': '', 'c.email': '' });
  });
});
