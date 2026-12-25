import { anAutomation } from '@ab/shared/testing';
import type { AutomationStep } from '@ab/shared';

const TAG = 'a7000000-0000-4000-8000-000000000010';

/** A crm_automations row as AutomationsRepo reads it, built from the contract's builder. */
export function record(steps: AutomationStep[] = [{ kind: 'end', key: 'e' }], live = true) {
  const a = anAutomation().on().withSteps(steps).build();
  return {
    id: a.id,
    name: a.name,
    state: a.state,
    stop_reason: null,
    draft: { ...a.draft, trigger: { kind: 'tag_added' as const, tag_id: TAG } },
    imported: false,
    version: a.version,
    updated_at: a.updated_at,
    live: live ? { no: 1, trigger_kind: 'tag_added', published_at: a.updated_at } : null,
  };
}
