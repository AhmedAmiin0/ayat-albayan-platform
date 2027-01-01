import type { Action, Job, PrivateStore } from './plan.schemas.ts';

/** A job whose dump at least one store took. */
export interface Dump {
  at: number;
  job: Job;
}

/** The database's size about a week ago, and how many hours ago that was. */
export interface PastSize {
  mb: number;
  hours: number;
}

/** What one start does. */
export interface Decision {
  action: Action;
  /** The run that holds the file; only a refill has one. */
  run: number | null;
  /** The stores that get this file; only a refill has some. */
  stores: readonly PrivateStore[];
  /** One plain sentence for the public log. */
  reason: string;
}

export interface Plan extends Decision {
  /** More than 30 hours have passed since the newest good copy. */
  late: boolean;
  /** This run's own dump is restored and compared. */
  test: boolean;
  week: PastSize | null;
}
