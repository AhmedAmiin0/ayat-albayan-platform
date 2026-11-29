import { describe, expect, it } from 'vitest';
import { ApiError } from '@ab/web-kit';
import { profileGap } from '@/features/people/students/profile/StudentProfilePage/ProfileUnavailable/profile-gap';

describe('profileGap (UX-R2-77)', () => {
  it('is loading with no error yet', () => {
    expect(profileGap(null)).toBe('loading');
  });

  it('is missing only on a 404', () => {
    expect(profileGap(new ApiError(404, { code: 'not_found' }))).toBe('missing');
    expect(profileGap(new ApiError(403, { code: 'forbidden' }))).toBe('failed');
  });

  it('is failed for a network error', () => {
    expect(profileGap(new TypeError('Failed to fetch'))).toBe('failed');
  });
});
