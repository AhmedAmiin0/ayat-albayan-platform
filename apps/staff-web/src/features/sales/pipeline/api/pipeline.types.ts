import type { RouteOwner as PipelineBase } from '@ab/catalog';
import type { LeadStatus } from '@ab/catalog';
import type {
  PipelineLock,
  PipelineMoveRefusal,
  PipelineMoveReason,
  PipelinesError,
} from '@ab/shared';
import type { chatLink } from '@/features/messaging/inbox';

/** Where an action of a card goes: the booking wizard, the chat, or the sales register dialog. */
export type ActionTarget =
  | {
      kind: 'wizard';
      to: '/admin/book';
      search: { leadId: string; phone: string; name: string | undefined; pkg: '8' | undefined };
    }
  | { kind: 'chat'; link: ChatLink }
  | { kind: 'register' };

/** Why a move did not land: the server's 409/403 body, `gone` (404) or `failed` (anything else). */
export interface MoveFailure {
  code: PipelineMoveRefusal['code'] | 'gone' | 'failed';
  stage?: LeadStatus;
  reason?: PipelineMoveReason | null;
  at?: string | null;
  lock?: PipelineLock;
}

/** The chat of a card in the viewer's tree (`chatLink` of the inbox). */
export type ChatLink = ReturnType<typeof chatLink>;

/** The pipeline base roles: a teacher or an assistant never reaches it. */
export type { PipelineBase };

/** Why a deal write did not land: 404 `gone`, a 409/403 code, or `failed` (anything else). */
export interface DealFailure {
  code: PipelinesError | 'stage_changed' | 'gone' | 'failed';
  /** stage_changed: the stage the deal is in now. */
  stage?: string;
}
