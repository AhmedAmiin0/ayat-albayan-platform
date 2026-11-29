import type { PackageSize, SubscriptionStatus } from '@ab/catalog';
import type { RenewalRefusal } from './renewal-start.schemas';

/** What makes two packages the same offer: size, lesson length and lesson count. */
export interface RenewalTerms {
  package: PackageSize | null;
  duration: number;
  lessons_total: number;
}

/** One of the student's packages, as the renewal rule reads it. */
export interface StartPackage extends RenewalTerms {
  id: string;
  status: SubscriptionStatus;
  /** Academy day, YYYY-MM-DD. */
  starts_on: string;
  remaining: number;
  /** Lessons counted on the platform, without the ones used before it. */
  used_here: number;
  /** Academy day of its last lesson (held or projected), else its course's last day, else null. */
  ends_on: string | null;
}

export interface RenewalStartInput {
  packages: readonly StartPackage[];
  terms: RenewalTerms;
  /** The day the form sent; the academy's today stands for «the default day». */
  startsOn: string;
  /** The academy's today on the server. */
  today: string;
  lessonsUsedBefore: number;
}

/**
 * `details`: the open package's `id` (duplicate), or for an overlap the first allowed day `from` and
 * the package in the way: its `id`, `status` and last day `until`.
 */
export type RenewalStartResult =
  | { ok: true; startsOn: string }
  | { ok: false; code: RenewalRefusal; details: Readonly<Record<string, string>> };
