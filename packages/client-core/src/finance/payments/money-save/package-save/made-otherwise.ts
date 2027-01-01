import { type PackageId, TIER_PACKAGE_SIZE } from '@ab/money';
import type { AnsweredPackage, AskedPackage } from './package-save.types';

type Term = (answered: AnsweredPackage) => boolean;

const sizeOf = ({ tier, count }: { tier?: PackageId; count?: number }) =>
  tier === undefined ? { size: null, count } : { size: TIER_PACKAGE_SIZE[tier], count: undefined };

const lengthKept: Term = ({ asked, made }) => asked.pricing.duration === made.duration;

const sizeKept: Term = ({ asked, made }) => {
  const { size, count = made.lessons_total } = sizeOf(asked.pricing);
  return size === made.package && count === made.lessons_total;
};

const priceOf = ({ customPrice, expectedPrice }: AskedPackage) => customPrice ?? expectedPrice;

/** What sets the price beside length and size: an own one stands for the discount alone. */
const rateOf = ({ pricing: { discount, country }, customPrice }: AskedPackage) =>
  JSON.stringify([country, customPrice ?? { discount }]);

/** An answer names no discount: only another price on screen tells two of them apart. */
const priceKept: Term = ({ asked, made, tries }) => {
  const price = priceOf(asked);
  const toldApart = (other: AskedPackage) =>
    rateOf(other) === rateOf(asked) || (price !== undefined && priceOf(other) !== price);
  return tries.every(toldApart) && (price ?? made.price) === made.price;
};

/**
 * The server starts a package of today after the current one (`renewalStart`), and keeps any other
 * day. A later day that an earlier try asked for is that try's.
 */
const dayKept: Term = ({ asked: { startsOn }, made: { starts_on: day }, tries, today }) => {
  if (startsOn === day) return true;
  const serversOwn = startsOn === undefined || (startsOn === today && day > today);
  return serversOwn && tries.every((other) => other.startsOn !== day);
};

const usedKept: Term = ({ asked: { lessonsUsedBefore: used = 0 }, made }) =>
  (made.lessons_used_before ?? used) === used;

const TERMS: readonly Term[] = [lengthKept, sizeKept, priceKept, dayKept, usedKept];

const termsOf = (asked: AskedPackage) =>
  JSON.stringify([asked.pricing, asked.startsOn, priceOf(asked), asked.lessonsUsedBefore]);

/** Whatever the server made of it then, it is what was asked for. */
const askedAlone: Term = ({ asked, tries }) =>
  tries.every((other) => termsOf(other) === termsOf(asked));

/**
 * The server answers a known clientRequestId with the package already made for it and compares only
 * the student: after a lost answer and a changed form, what exists is the first package. One that
 * is paid has been seen by then: it is not the package that is sold now.
 */
export const madeOtherwise = (answered: AnsweredPackage): boolean =>
  answered.made.paid !== 0 || (!askedAlone(answered) && TERMS.some((kept) => !kept(answered)));
