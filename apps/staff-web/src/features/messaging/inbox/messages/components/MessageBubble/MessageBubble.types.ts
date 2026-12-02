import type { MessageView } from '@ab/shared';

export interface MessageBubbleProps {
  message: MessageView;
  /** Its template is not approved yet, so the sender leaves it queued. */
  waitingTemplate: boolean;
  now: Date;
  /** Its newest correction reply; this one shows greyed as corrected. */
  correctedBy?: string | undefined;
}
