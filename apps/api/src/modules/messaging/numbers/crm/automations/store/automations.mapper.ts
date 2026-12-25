import {
  automationDetailSchema,
  automationDraftSchema,
  automationRowSchema,
  type AutomationDetail,
  type AutomationDraft,
  type AutomationRow,
  type PublishProblem,
} from '@ab/shared';
import type { AutomationRecord } from './store.types';

/** A draft that no longer parses (an older shape) opens as an empty one with its name. */
export const draftOf = (record: AutomationRecord): AutomationDraft => {
  const parsed = automationDraftSchema.safeParse(record.draft);
  if (parsed.success) return parsed.data;
  return { ...EMPTY_DRAFT, name: record.name };
};

export const EMPTY_DRAFT: AutomationDraft = {
  name: '',
  trigger: null,
  steps: [],
  once: true,
  include_families: false,
  sender_key: null,
};

export function toAutomationRow(record: AutomationRecord, startsToday: number): AutomationRow {
  return automationRowSchema.parse({
    id: record.id,
    name: record.name,
    state: record.state,
    stop_reason: record.stop_reason,
    trigger_kind: record.live?.trigger_kind ?? null,
    live_no: record.live?.no ?? null,
    starts_today: startsToday,
    imported: record.imported,
    version: record.version,
    updated_at: record.updated_at,
  });
}

interface DetailInput {
  record: AutomationRecord;
  startsToday: number;
  problems: PublishProblem[];
  now: Date;
}

export function toAutomationDetail(input: DetailInput): AutomationDetail {
  const row = toAutomationRow(input.record, input.startsToday);
  return automationDetailSchema.parse({
    ...row,
    draft: draftOf(input.record),
    live_published_at: input.record.live?.published_at ?? null,
    problems: input.problems,
    server_now: input.now.toISOString(),
  });
}
