import { expect, it } from 'vitest';
import { genderPatch } from './teacher-filters.helpers';

it('another gender drops the picked teacher; «any» clears the choice', () => {
  expect(genderPatch('female')).toEqual({ genderPref: 'female', teacher: null });
  expect(genderPatch('any')).toEqual({ genderPref: null, teacher: null });
});
