import type { BroadcastDetail, HoldReason } from '../../../messaging';

const AT = '2027-01-02T08:00:00.000Z';

const BASE: BroadcastDetail = {
  id: 'b7100000-0000-4000-8000-000000000001',
  name: 'حملة جديدة',
  state: 'draft',
  wait_reason: null,
  held_reason: null,
  template_key: null,
  starts_at: null,
  started_at: null,
  finished_at: null,
  people_total: null,
  outcomes: {},
  version: 1,
  created_at: AT,
  sender_key: null,
  params: {},
  audience: null,
  per_minute: 20,
  day_cap: 250,
  left_out: {},
  tests_sent: 0,
  last_test_at: null,
  copy_of: null,
  server_now: AT,
};

const READY: Partial<BroadcastDetail> = {
  sender_key: 'b7100000-0000-4000-8000-000000000002',
  template_key: 'offer',
  params: { 1: { source: 'first_name', fallback: 'أخي الكريم' } },
  audience: {
    source: { kind: 'group', group: 'trial_attended' },
    include: { families: false, never_wrote: false },
  },
  people_total: 3,
  left_out: { stopped: 1 },
  started_at: AT,
};

interface BroadcastBuilder {
  running: () => BroadcastBuilder;
  held: (reason: HoldReason) => BroadcastBuilder;
  done: () => BroadcastBuilder;
  build: () => BroadcastDetail;
}

/** One campaign as the detail route answers it: `aBroadcast().running().build()`. */
export function aBroadcast(row: BroadcastDetail = BASE): BroadcastBuilder {
  const next = (over: Partial<BroadcastDetail>) => aBroadcast({ ...row, ...READY, ...over });
  return {
    running: () => next({ state: 'running', version: 2, outcomes: { queued: 1, sent: 1 } }),
    held: (reason) => next({ state: 'held', held_reason: reason, version: 3 }),
    done: () => next({ state: 'done', finished_at: AT, version: 4 }),
    build: () => row,
  };
}
