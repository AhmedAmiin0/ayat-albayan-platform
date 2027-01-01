import { ApiError, t } from '@ab/web-kit';
import { expect, it } from 'vitest';
import { peopleErrorText } from './api';

it('a boy’s file set to girl while a man teaches says what to do first (R-OPEN)', () => {
  const refused = new ApiError(409, { code: 'gender_rule' });
  expect(peopleErrorText(refused)).toBe(t.genderRule.genderRefused);
  expect(peopleErrorText(new ApiError(500))).toBe(t.peopleEdit.errors.generic);
});
