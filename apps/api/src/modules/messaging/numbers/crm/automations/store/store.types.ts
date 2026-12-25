import type { Json } from '@ab/db';

/** A crm_automations row with its live version, as AutomationsRepo reads it. */
export interface AutomationRecord {
  id: string;
  name: string;
  state: string;
  stop_reason: string | null;
  draft: Json;
  imported: boolean;
  version: number;
  updated_at: string;
  live: { no: number; trigger_kind: string; published_at: string } | null;
}

export interface AutomationWrite {
  id: string;
  actor: string;
  version: number;
  body: Json;
}

export interface StateWrite {
  id: string;
  actor: string;
  from: string;
  to: 'on' | 'off';
  version: number;
}

export interface RunsPageInput {
  automationId: string;
  state: string | null;
  after: { at: string; id: string } | null;
  limit: number;
}

export interface RunRecord {
  id: string;
  contact_id: string;
  state: string;
  end_reason: string | null;
  next_step: string | null;
  is_test: boolean;
  started_at: string;
  updated_at: string;
}

export interface TagWrite {
  runId: string;
  version: number;
  tagId: string;
  op: 'add' | 'remove';
  step: Json;
}

export interface AssignWrite {
  runId: string;
  version: number;
  conversationId: string;
  profileId: string;
  by: string;
  step: Json;
}
