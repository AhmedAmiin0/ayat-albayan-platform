import type { Draft } from '@/features/messaging/inbox/composer/lib/draft-store';
import type { Sent } from '@/features/messaging/inbox/composer/lib/use-text-send';

export interface TextParts {
  head: string;
  /** What waits in the box for the next send; empty when the text fits in one. */
  rest: string;
}

export interface PartsSend {
  phone: string;
  /** The box's draft at the send (its failed attempt decides the first part's request id). */
  draft: Draft;
  /** The trimmed text to send. */
  body: string;
  /** Only the first part answers a message or corrects one. */
  links: Pick<Sent, 'replyTo' | 'correctsId' | 'editSession'>;
  /** Runs once the last part went (a staged saved-reply file waits for it). */
  after?: (() => void) | undefined;
  mutate: (sent: Sent) => void;
}
