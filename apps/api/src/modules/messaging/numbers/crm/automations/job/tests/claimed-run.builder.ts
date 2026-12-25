import type { AutomationStep } from '@ab/shared';
import type { ClaimedRun, RunFacts } from '@/modules/messaging/numbers/crm/automations/store';
import type { ActionInput } from '@/modules/messaging/numbers/crm/automations/job/next-action.types';

export const NOW = new Date('2027-01-04T09:00:00.000Z');
const STARTED = '2027-01-04T08:00:00.000Z';
export const RUN_ID = 'b7000000-0000-4000-8000-000000000001';

const RUN: ClaimedRun = {
  run_id: RUN_ID,
  automation_id: 'b7000000-0000-4000-8000-000000000002',
  version_id: 'b7000000-0000-4000-8000-000000000003',
  contact_id: 'b7000000-0000-4000-8000-000000000004',
  next_step: 's1',
  depth: 1,
  is_test: false,
  started_at: STARTED,
  version: 2,
};

const FACTS: RunFacts = {
  run_id: RUN_ID,
  run_state: 'working',
  automation_state: 'on',
  include_families: false,
  on_by: 'b7000000-0000-4000-8000-000000000005',
  on_by_active: true,
  sender_key: 'b7000000-0000-4000-8000-000000000006',
  steps: [{ kind: 'end', key: 's1' }],
  contact_found: true,
  tag_ids: [],
  fields: {},
  is_lead: true,
  has_guardian: false,
  lead_status: 'new',
  follow_up_paused: false,
  last_inbound_at: '2027-01-04T07:00:00.000Z',
  staff_wrote: false,
  stopped: false,
  today_sent: 0,
  zone: 'Asia/Riyadh',
  conversation_id: 'b7000000-0000-4000-8000-000000000007',
  display_name: 'سالم العتيبي',
};

interface RunBuilder {
  facts: (over: Partial<RunFacts>) => RunBuilder;
  run: (over: Partial<ClaimedRun>) => RunBuilder;
  steps: (steps: AutomationStep[], next?: string) => RunBuilder;
  at: (now: Date) => RunBuilder;
  ctx: (over: Partial<ActionInput['ctx']>) => RunBuilder;
  build: () => ActionInput;
}

const BASE: ActionInput = {
  run: RUN,
  facts: FACTS,
  ctx: { now: NOW, sectionOn: true, followUpsOn: false },
};

/** A claimed run with its facts: `aClaimedRun().facts({ stopped: true }).build()`. */
export function aClaimedRun(input: ActionInput = BASE): RunBuilder {
  const next = (over: Partial<ActionInput>) => aClaimedRun({ ...input, ...over });
  return {
    facts: (over) => next({ facts: { ...input.facts, ...over } }),
    run: (over) => next({ run: { ...input.run, ...over } }),
    steps: (steps, key = steps[0]?.key ?? 's1') =>
      next({ facts: { ...input.facts, steps }, run: { ...input.run, next_step: key } }),
    at: (now) => next({ ctx: { ...input.ctx, now } }),
    ctx: (over) => next({ ctx: { ...input.ctx, ...over } }),
    build: () => input,
  };
}
