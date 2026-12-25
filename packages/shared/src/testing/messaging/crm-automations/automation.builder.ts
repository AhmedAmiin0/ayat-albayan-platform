import type { AutomationDetail, AutomationStep, AutomationTrigger } from '../../../messaging';

const AT = '2027-01-02T08:00:00.000Z';

const BASE: AutomationDetail = {
  id: 'a7000000-0000-4000-8000-000000000001',
  name: 'ترحيب بالعملاء الجدد',
  state: 'off',
  stop_reason: null,
  trigger_kind: null,
  live_no: null,
  starts_today: 0,
  imported: false,
  version: 1,
  updated_at: AT,
  draft: {
    name: 'ترحيب بالعملاء الجدد',
    trigger: { kind: 'tag_added', tag_id: 'a7000000-0000-4000-8000-000000000010' },
    steps: [],
    once: true,
    include_families: false,
    sender_key: 'a7000000-0000-4000-8000-000000000020',
  },
  live_published_at: null,
  problems: [],
  server_now: AT,
};

interface AutomationBuilder {
  on: () => AutomationBuilder;
  stopped: () => AutomationBuilder;
  published: () => AutomationBuilder;
  imported: () => AutomationBuilder;
  startingOn: (trigger: AutomationTrigger) => AutomationBuilder;
  withSteps: (steps: AutomationStep[]) => AutomationBuilder;
  build: () => AutomationDetail;
}

/** One automation as GET /crm/automations/:id answers: `anAutomation().on().build()`. */
export function anAutomation(row: AutomationDetail = BASE): AutomationBuilder {
  const next = (over: Partial<AutomationDetail>) => anAutomation({ ...row, ...over });
  const draft = (over: Partial<AutomationDetail['draft']>) => ({ ...row.draft, ...over });
  const live = { live_no: 1, live_published_at: AT, trigger_kind: row.draft.trigger?.kind ?? null };
  return {
    published: () => next(live),
    on: () => next({ ...live, state: 'on' }),
    stopped: () => next({ state: 'stopped', stop_reason: 'too_many_starts' }),
    imported: () => next({ imported: true }),
    startingOn: (trigger) => next({ draft: draft({ trigger }) }),
    withSteps: (steps) => next({ draft: draft({ steps }) }),
    build: () => row,
  };
}
