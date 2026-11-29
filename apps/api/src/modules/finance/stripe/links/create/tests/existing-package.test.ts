import { describe, expect, it } from 'vitest';
import { STUDENT_ID, SUB_ID } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { linkRow } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import {
  existingPackageError,
  existingPackageProblem,
  isPayablePackage,
} from '@/modules/finance/stripe/links/create/existing-package';

const NOW = new Date('2026-11-29T10:00:00Z');
const SUB = { id: SUB_ID, student: { id: STUDENT_ID }, status: 'unpaid' as const, paid: 0 };
const OTHER_STUDENT = '7c000000-0000-4000-8000-000000000009';
const at = (links = [linkRow({ subscription_id: 'another-package' })]) => ({
  studentId: STUDENT_ID,
  links,
  now: NOW,
});

describe('existingPackageProblem: a link may pay the student’s open unpaid package as it is', () => {
  it('an unpaid package of hers with nothing paid and no open link: no problem', () => {
    expect(existingPackageProblem(SUB, at())).toBeNull();
    expect(existingPackageProblem(SUB, at([]))).toBeNull();
  });

  it('another student’s package reads as not found', () => {
    const sub = { ...SUB, student: { id: OTHER_STUDENT } };
    expect(existingPackageProblem(sub, at())).toBe('subscription_not_found');
  });

  it('a paid, active or cancelled package is not unpaid', () => {
    for (const status of ['active', 'cancelled', 'expired', 'paused', 'trial'] as const)
      expect(existingPackageProblem({ ...SUB, status }, at())).toBe('package_not_unpaid');
  });

  it('an unpaid package with a part paid already has payments', () => {
    expect(existingPackageProblem({ ...SUB, paid: 10 }, at())).toBe('has_payments');
  });

  it('an open or processing link on it blocks; an expired, cancelled one does not', () => {
    expect(existingPackageProblem(SUB, at([linkRow()]))).toBe('link_already_open');
    const processing = linkRow({ expires_at: '2026-11-01T00:00:00Z', processing: true });
    expect(existingPackageProblem(SUB, at([processing]))).toBe('link_already_open');
    const expired = linkRow({ expires_at: '2026-11-29T09:59:59Z' });
    expect(existingPackageProblem(SUB, at([expired]))).toBeNull();
    expect(existingPackageProblem(SUB, at([linkRow({ status: 'cancelled' })]))).toBeNull();
  });

  it('the first problem wins: another student’s paid package is not found', () => {
    const sub = { ...SUB, student: { id: OTHER_STUDENT }, status: 'active' as const, paid: 9 };
    expect(existingPackageProblem(sub, at([linkRow()]))).toBe('subscription_not_found');
  });

  it('isPayablePackage: the quote lists only packages without a problem', () => {
    expect(isPayablePackage(at())(SUB)).toBe(true);
    expect(isPayablePackage(at([linkRow()]))(SUB)).toBe(false);
  });
});

describe('existingPackageError: 404 for a package not found, 409 for the rest', () => {
  it.each([
    ['subscription_not_found', 404],
    ['package_not_unpaid', 409],
    ['has_payments', 409],
    ['link_already_open', 409],
  ] as const)('%s → %i with its code', (code, status) => {
    const e = existingPackageError(code);
    expect([e.getStatus(), e.getResponse()]).toEqual([status, { code, message: code }]);
  });
});
