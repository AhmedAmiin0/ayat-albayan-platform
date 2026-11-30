import { describe, expect, it } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { photoErrorText } from './photo-error';

describe('photoErrorText', () => {
  it('anything but an API error with a string code is the generic text', () => {
    expect(photoErrorText(new Error('x'))).toBe(t.staffPhoto.errors.generic);
    expect(photoErrorText(new ApiError(500, null))).toBe(t.staffPhoto.errors.generic);
    expect(photoErrorText(new ApiError(500, { code: 7 }))).toBe(t.staffPhoto.errors.generic);
    expect(photoErrorText(new ApiError(500, { code: 'nope_unknown' }))).toBe(
      t.staffPhoto.errors.generic,
    );
  });

  it('a file code reads the account message, not the generic text', () => {
    expect(photoErrorText(new ApiError(400, { code: 'avatar_too_large' }))).not.toBe(
      t.staffPhoto.errors.generic,
    );
  });
});
