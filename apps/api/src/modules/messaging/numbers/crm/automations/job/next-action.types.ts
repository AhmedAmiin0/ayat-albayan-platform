import type { AutomationMessage, EndReason } from '@ab/shared';
import type { ClaimedRun, RunFacts } from '@/modules/messaging/numbers/crm/automations/store';

/** What crm_automation_advance writes: the step row (when step_key) and the run's next state. */
export interface AdvanceStep {
  step_key: string | null;
  outcome?: string;
  next_step: string | null;
  due_at?: string;
  end_reason?: EndReason;
  message_id?: string;
  failed?: boolean;
}

export interface PassContext {
  now: Date;
  sectionOn: boolean;
  followUpsOn: boolean;
}

export interface ActionInput {
  run: ClaimedRun;
  facts: RunFacts;
  ctx: PassContext;
}

/** The one thing a pass does with a claimed run. */
export type NextAction =
  | { kind: 'end'; reason: EndReason }
  | { kind: 'halt'; reason: 'actor_gone' }
  | { kind: 'defer'; until: Date }
  | { kind: 'advance'; step: AdvanceStep }
  | {
      kind: 'send';
      stepKey: string;
      message: AutomationMessage;
      next: string | null;
      expiresAt: Date;
    }
  | { kind: 'tag'; op: 'add' | 'remove'; tagId: string; step: AdvanceStep }
  | { kind: 'assign'; to: string; conversationId: string; step: AdvanceStep };
