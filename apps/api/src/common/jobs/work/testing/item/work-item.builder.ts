import type { EventOf } from '@ab/shared';
import type { WorkItem } from '@/common/jobs/work/work.schemas';
import { PROBE_KIND } from '@/common/jobs/work/testing/probe.work';
import type { ClaimedBuilder, GivenUpBuilder } from './work-item.builder.types';

const CLAIMED: WorkItem = {
  id: 7,
  kind: PROBE_KIND,
  payload: { n: 1 },
  tries: 1,
  waits: 0,
  token: '5a1e2b3c-4d5e-4f60-8a71-b2c3d4e5f607',
  code: null,
  first_due_at: '2026-12-24T12:00:00.123456+00:00',
};

const GIVEN_UP: EventOf<'work_item.failed'> = {
  id: '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f',
  occurred_at: '2026-12-24T09:05:00+00:00',
  kind: 'work_item.failed',
  payload: { item_id: 42, kind: PROBE_KIND, subject: '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b' },
};

/** A row as claim_work hands it out: `aClaimedItem().tried(3).build()`. */
export function aClaimedItem(item: WorkItem = CLAIMED): ClaimedBuilder {
  return {
    of: (kind, payload) => aClaimedItem({ ...item, kind, payload }),
    tried: (tries, code = null) => aClaimedItem({ ...item, tries, code }),
    build: () => item,
  };
}

/** work_item.failed as finish_work writes it: `aGivenUpItem().of('report.paper').build()`. */
export function aGivenUpItem(event: EventOf<'work_item.failed'> = GIVEN_UP): GivenUpBuilder {
  const about = (payload: Partial<typeof event.payload>) =>
    aGivenUpItem({ ...event, payload: { ...event.payload, ...payload } });
  return {
    of: (kind) => about({ kind }),
    numbered: (item_id) => about({ item_id }),
    at: (occurred_at) => aGivenUpItem({ ...event, occurred_at }),
    build: () => event,
  };
}
