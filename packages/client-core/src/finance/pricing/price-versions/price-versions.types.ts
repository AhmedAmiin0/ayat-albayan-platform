import type { PackageId, WeeklyDuration } from '@ab/money';
import type {
  ChangePricePlan,
  PriceListVersion,
  PriceListVersions,
  PublishPriceListInput,
  StudentPricePlan,
} from '@ab/shared';
import type { RouteQueryContext } from '../../../core/query';

interface Read<T> {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<T>;
  staleTime: number;
}

export type PriceVersionsQuery = Read<PriceListVersions>;
export type StudentPricePlanQuery = Read<StudentPricePlan>;

export interface ChangePlanInput extends ChangePricePlan {
  studentId: string;
}

export interface PriceVersionsCalls {
  publish: (body: PublishPriceListInput) => Promise<PriceListVersion>;
  changePlan: (input: ChangePlanInput) => Promise<StudentPricePlan>;
}

/** One priced cell of a version: a package at a lesson length. */
export interface PriceCell {
  pkg: PackageId;
  minutes: WeeklyDuration;
  price: number;
}

/** A cell a new version changes; `big` when it moves more than 30 % (a likely typo). */
export interface PriceChange {
  pkg: PackageId;
  minutes: WeeklyDuration;
  from: number;
  to: number;
  big: boolean;
}
