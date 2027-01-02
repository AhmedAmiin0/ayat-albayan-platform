import { Injectable } from '@nestjs/common';
import type { RenewalRow, RenewalState } from '@/modules/finance/stripe/renewals/renewals.types';

const NOT_BUILT = 'RenewalsRepo is not built';

/** package_renewals, and the few rows beside it that only a renewal changes. */
@Injectable()
export class RenewalsRepo {
  /** Notes the packages that finished since the last call; how many are new. */
  note(_on: boolean): Promise<number> {
    throw new Error(NOT_BUILT);
  }

  /** Every row that is not closed. */
  open(): Promise<RenewalRow[]> {
    throw new Error(NOT_BUILT);
  }

  byLink(_linkId: string): Promise<RenewalRow | null> {
    throw new Error(NOT_BUILT);
  }

  /** Compare-and-set on the state; false when another run moved the row first. */
  move(_input: {
    id: string;
    from: RenewalState;
    to: RenewalState;
    linkId?: string;
  }): Promise<boolean> {
    throw new Error(NOT_BUILT);
  }

  close(_id: string, _why: string): Promise<void> {
    throw new Error(NOT_BUILT);
  }

  /** Deletes a row that is still waiting, so the package may start again. */
  forget(_id: string): Promise<void> {
    throw new Error(NOT_BUILT);
  }

  told(_id: string, _why: string): Promise<void> {
    throw new Error(NOT_BUILT);
  }

  /** Gives an open link without a package its package; false when it was no longer so. */
  attach(_linkId: string, _subscriptionId: string): Promise<boolean> {
    throw new Error(NOT_BUILT);
  }

  /** A new end for a link whose stored status is open, also when its time is over. */
  renewLink(_linkId: string, _until: Date): Promise<boolean> {
    throw new Error(NOT_BUILT);
  }

  /** The row's own messages that are still queued never leave. */
  withdraw(_id: string): Promise<void> {
    throw new Error(NOT_BUILT);
  }

  /** The finished package's tasks that the system closed are open again. */
  reopenTasks(_id: string): Promise<void> {
    throw new Error(NOT_BUILT);
  }

  /** The profile a link of this student is made by; null without any enabled admin. */
  maker(_studentId: string): Promise<string | null> {
    throw new Error(NOT_BUILT);
  }
}
