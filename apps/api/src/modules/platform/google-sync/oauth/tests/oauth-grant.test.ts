import { describe, expect, it } from 'vitest';
import { isAcademyAccount } from '@/modules/platform/google-sync/oauth/oauth-grant';

describe('isAcademyAccount', () => {
  it('accepts the first account connected', () => {
    expect(isAcademyAccount('academy@example.test', null)).toBe(true);
  });

  it('accepts the same account again', () => {
    expect(isAcademyAccount('academy@example.test', 'academy@example.test')).toBe(true);
  });

  it('refuses another account than the one connected', () => {
    expect(isAcademyAccount('other@example.test', 'academy@example.test')).toBe(false);
  });

  it('refuses a grant whose email could not be read', () => {
    expect(isAcademyAccount(null, null)).toBe(false);
    expect(isAcademyAccount('', 'academy@example.test')).toBe(false);
  });
});
