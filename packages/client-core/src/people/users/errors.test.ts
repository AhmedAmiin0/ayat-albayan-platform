import { describe, expect, it } from 'vitest';
import { ApiError, needsRightText, userErrors } from '../..';

const needsRight = { 'staff.papers': 'يحتاج صلاحية الأوراق' };
const errors = userErrors(() => ({
  errors: { generic: 'عام', users_email_taken: 'مأخوذ', permission_not_held: 'لا تملكها' },
  needsRight,
  tables: { lessons: 'الحلقات' },
}));
const notHeld = (permission: unknown, code = 'permission_not_held') =>
  new ApiError(403, { code, permission });

describe('userErrors', () => {
  it('maps the API code, the generic text for anything else', () => {
    expect(errors.userErrorText(new ApiError(409, { code: 'users_email_taken' }))).toBe('مأخوذ');
    expect(errors.userErrorText(new ApiError(500, null))).toBe('عام');
    expect(errors.userErrorText(new Error('x'))).toBe('عام');
  });

  it('a right with words of its own says those, any other the general ones', () => {
    expect(errors.userErrorText(notHeld('staff.papers'))).toBe('يحتاج صلاحية الأوراق');
    expect(errors.userErrorText(notHeld('users.write'))).toBe('لا تملكها');
    expect(errors.userErrorText(notHeld(undefined))).toBe('لا تملكها');
  });

  it('history references only for users_has_history', () => {
    const refs = [{ table: 'lessons', count: 2 }];
    expect(errors.historyReferences(new ApiError(409, { code: 'users_has_history', references: refs }))).toEqual(refs);
    expect(errors.historyReferences(new ApiError(409, { code: 'users_has_history' }))).toEqual([]);
    expect(errors.historyReferences(new ApiError(409, { code: 'other' }))).toBeNull();
  });

  it('a table label, or the raw name', () => {
    expect(errors.tableLabel('lessons')).toBe('الحلقات');
    expect(errors.tableLabel('payouts')).toBe('payouts');
  });
});

describe('needsRightText', () => {
  it('is the words of the right that is missing', () => {
    expect(needsRightText(notHeld('staff.papers'), needsRight)).toBe('يحتاج صلاحية الأوراق');
  });

  it.each([
    ['a right without words', notHeld('users.write')],
    ['no right named', notHeld(undefined)],
    ['another refusal that names one', notHeld('staff.papers', 'forbidden')],
    ['no answer of the server', new Error('x')],
  ])('null: %s', (_, error) => {
    expect(needsRightText(error, needsRight)).toBeNull();
  });
});
