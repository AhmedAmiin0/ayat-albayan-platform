import { effectiveLinkStatus } from '@ab/shared';
import { z } from 'zod';
import { httpError } from '@/common/http/errors';
import { statusOf } from '@/modules/finance/stripe/links/payment-links.mapper';
import { existingProblemSchema } from './existing-package.schemas';
import type { ExistingContext, ExistingProblem, PackageState } from './existing-package.types';

type Link = ExistingContext['links'][number];

/** Another student's package is hidden as missing; the rest are a state conflict. */
const STATUS = z.record(existingProblemSchema, z.number()).readonly().decode({
  subscription_not_found: 404,
  package_not_unpaid: 409,
  has_payments: 409,
  link_already_open: 409,
});

/** A Stripe session may still be paid: open now, or an async payment pending past expiry. */
const isLive = (link: Link, now: Date): boolean =>
  link.processing ||
  effectiveLinkStatus({ status: statusOf(link), expires_at: link.expires_at }, now) === 'open';

const PROBLEM_CHECKS: Record<ExistingProblem, (s: PackageState, c: ExistingContext) => boolean> = {
  subscription_not_found: (s, c) => s.student.id !== c.studentId,
  package_not_unpaid: (s) => s.status !== 'unpaid',
  has_payments: (s) => s.paid > 0,
  link_already_open: (s, c) => c.links.some((l) => l.subscription_id === s.id && isLive(l, c.now)),
};

/** The first reason this package cannot get a link of its own, or null when it can. */
export function existingPackageProblem(
  sub: PackageState,
  ctx: ExistingContext,
): ExistingProblem | null {
  return existingProblemSchema.options.find((p) => PROBLEM_CHECKS[p](sub, ctx)) ?? null;
}

export const isPayablePackage =
  (ctx: ExistingContext) =>
  (sub: PackageState): boolean =>
    existingPackageProblem(sub, ctx) === null;

export const existingPackageError = (problem: ExistingProblem) =>
  httpError(STATUS[problem], problem);
