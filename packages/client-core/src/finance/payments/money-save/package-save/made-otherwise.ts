import { type PackageId, TIER_PACKAGE_SIZE } from '@ab/money';
import type { AnsweredPackage } from './package-save.types';

type Term = (answered: AnsweredPackage) => boolean;

const sizeOf = ({ tier, count }: { tier?: PackageId; count?: number }) =>
  tier === undefined ? { size: null, count } : { size: TIER_PACKAGE_SIZE[tier], count: undefined };

const lengthKept: Term = ({ asked, made }) => asked.pricing.duration === made.duration;

const sizeKept: Term = ({ asked, made }) => {
  const { size, count = made.lessons_total } = sizeOf(asked.pricing);
  return size === made.package && count === made.lessons_total;
};

const priceKept: Term = ({ asked, made }) =>
  (asked.customPrice ?? asked.expectedPrice ?? made.price) === made.price;

/**
 * The server starts a package of today after the current one (`renewalStart`), and keeps any other
 * day. A later day that an earlier try asked for is that try's.
 */
const dayKept: Term = ({ asked: { startsOn }, made: { starts_on: day }, tries, today }) => {
  if (startsOn === day) return true;
  const serversOwn = startsOn === undefined || (startsOn === today && day > today);
  return serversOwn && tries.every((other) => other.startsOn !== day);
};

/** A paid one has been seen by then: it is not the package that is sold now. */
const unpaid: Term = ({ made }) => made.paid === 0;

const TERMS: readonly Term[] = [lengthKept, sizeKept, priceKept, dayKept, unpaid];

/**
 * The server answers a known clientRequestId with the package already made for it and compares only
 * the student: after a lost answer and a changed form, what exists is the first package.
 */
export const madeOtherwise = (answered: AnsweredPackage): boolean =>
  TERMS.some((kept) => !kept(answered));
