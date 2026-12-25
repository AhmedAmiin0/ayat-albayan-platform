import type { Json } from '@ab/db';
import type { ClaimedRun, RunFacts } from '@/modules/messaging/numbers/crm/automations/store';
import type { QueueChatMessage } from '@/modules/messaging/whatsapp';
import type { NextAction } from './next-action.types';

/** The writes RunStep needs of AutomationJobRepo. */
export interface RunStepRepo {
  advance(runId: string, version: number, step: Json): Promise<boolean>;
  tag(input: {
    runId: string;
    version: number;
    tagId: string;
    op: 'add' | 'remove';
    step: Json;
  }): Promise<boolean>;
  halt(automationId: string, reason: string): Promise<boolean>;
  turns(): Promise<{ id: string; available: boolean; lastAssignedAt: string | null }[]>;
  assignStep(input: {
    runId: string;
    version: number;
    conversationId: string;
    profileId: string;
    by: string;
    step: Json;
  }): Promise<boolean>;
}

export interface StopBells {
  stopped(automationId: string, reason: string): Promise<void>;
}

export interface RunStepDeps {
  repo: RunStepRepo;
  queue: QueueChatMessage;
  bells: StopBells;
}

export interface RunStepInput {
  run: ClaimedRun;
  facts: RunFacts;
  action: NextAction;
}
