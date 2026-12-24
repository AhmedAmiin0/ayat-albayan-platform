import type { WorkDelivery } from '@/common/jobs/work/work-delivery.port';
import type { WorkRequest } from '@/common/jobs/work/work.types';
import type { FakeRow } from './work-store.fake.types';

/** Several processes over one table, and a clock the test moves. */
export interface WorkHarness {
  /** One more process, not started. */
  process(): WorkDelivery;
  /** Writes one item as enqueue_work does; resolves to its id. */
  ask(request: Partial<WorkRequest>): Promise<number>;
  /** A process takes the next item and dies with it in hand. */
  dieWithOne(): Promise<void>;
  passTime(ms: number): void;
  row(id: number): FakeRow;
}

export type WorkHarnessFactory = () => WorkHarness;
