import { AVATAR_MAX_BYTES } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { metaRefusal } from './avatar-refusal';

describe('metaRefusal: the stored type and size of a photo', () => {
  it('passes an allowed type within the size limit', () => {
    expect(metaRefusal({ size: 1, mime: 'image/jpeg' })).toBeNull();
    expect(metaRefusal({ size: AVATAR_MAX_BYTES, mime: 'image/png' })).toBeNull();
  });

  it('refuses a type that is not a photo before looking at the size', () => {
    expect(metaRefusal({ size: 0, mime: 'application/pdf' })).toBe('avatar_type');
  });

  it('refuses an empty or an oversized file', () => {
    expect(metaRefusal({ size: 0, mime: 'image/jpeg' })).toBe('avatar_too_large');
    expect(metaRefusal({ size: AVATAR_MAX_BYTES + 1, mime: 'image/jpeg' })).toBe('avatar_too_large');
  });
});
