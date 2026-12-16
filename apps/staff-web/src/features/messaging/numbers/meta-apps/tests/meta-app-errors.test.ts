import { describe, expect, it } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { metaAppErrorText } from '@/features/messaging/numbers/meta-apps/meta-app-errors';

const e = t.metaApps.errors;

describe('metaAppErrorText', () => {
  it('words a known code, and anything else as the generic retry', () => {
    const inUse = new ApiError(409, { code: 'meta_app_in_use', message: 'meta_app_in_use' });
    expect(metaAppErrorText(inUse)).toBe(e.meta_app_in_use);
    expect(metaAppErrorText(new ApiError(409, { code: 'other' }))).toBe(e.generic);
    expect(metaAppErrorText(new Error('down'))).toBe(e.generic);
  });

  it('an unknown failure takes the given fallback; a known code still wins', () => {
    const inUse = new ApiError(409, { code: 'meta_app_in_use', message: 'meta_app_in_use' });
    expect(metaAppErrorText(new Error('down'), e.deleteFailed)).toBe(e.deleteFailed);
    expect(metaAppErrorText(inUse, e.deleteFailed)).toBe(e.meta_app_in_use);
  });
});
