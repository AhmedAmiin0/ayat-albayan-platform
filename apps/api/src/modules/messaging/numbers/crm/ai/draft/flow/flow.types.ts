import type { CrmAnswerHandOverReason } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';
import type { AnswerKnowledge, AnswerTurn } from '@/modules/messaging/numbers/crm/ai/answer';

export type AnswerOutcome =
  | {
      state: 'shown';
      text: string;
      sources: readonly AnswerKnowledge[];
      tokensIn: number;
      tokensOut: number;
    }
  | { state: 'handed_over'; reason: CrmAnswerHandOverReason; tokensIn: number; tokensOut: number };

/** One run of the answer flow: a chat's draft or a trial on the knowledge only. */
export interface AnswerRun {
  mode: 'draft' | 'try';
  user: AuthUser;
  requestId: string;
  conversationId: string | null;
  forMessageId: string | null;
  turns: readonly AnswerTurn[];
}
