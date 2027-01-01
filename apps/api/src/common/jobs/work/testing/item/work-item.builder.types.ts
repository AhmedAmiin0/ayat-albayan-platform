import type { EventOf } from '@ab/shared';
import type { WorkItem } from '@/common/jobs/work/work.schemas';

export interface ClaimedBuilder {
  of: (kind: string, payload: unknown) => ClaimedBuilder;
  /** `tries` counts the one in hand; `code` is how the try before ended. */
  tried: (tries: number, code?: string | null) => ClaimedBuilder;
  build: () => WorkItem;
}

export interface GivenUpBuilder {
  of: (kind: string) => GivenUpBuilder;
  numbered: (item: number) => GivenUpBuilder;
  at: (occurredAt: string) => GivenUpBuilder;
  build: () => EventOf<'work_item.failed'>;
}
