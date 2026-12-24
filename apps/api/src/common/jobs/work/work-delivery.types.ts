import type { WorkStore } from './work.types';

export interface WorkDeliveryDeps {
  store: WorkStore;
  /** WORK_QUEUE_URL: only a delivery with a store of its own needs it. */
  queueUrl: string | undefined;
  /** This process offers what is due; one that only takes does not. */
  fills: boolean;
}
