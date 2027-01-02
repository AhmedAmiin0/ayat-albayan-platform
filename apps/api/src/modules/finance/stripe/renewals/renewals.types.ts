import type { StudentStatus } from '@ab/catalog';
import type { Tables } from '@ab/db';
import type { SubscriptionView } from '@ab/money';
import type { RenewalVerdict, RenewalWhy, TemplateParams } from '@ab/shared';
import type { LinkCancel } from '@/modules/finance/stripe/links/link-cancel';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';

// What the parts of the package renewal hand each other (docs/30 §6).

/** One finished package; its id is the key. */
export type RenewalRow = Tables<'package_renewals'>;

export type RenewalState = 'waiting' | 'link_sent' | 'notice_sent' | 'reply_sent' | 'closed';

/** on: all is open. blocked: the rule is on, but nothing can be sent now. off: the rule is off. */
export type RenewalMode = 'on' | 'blocked' | 'off';

export interface RenewalFacts {
  student: { id: string; name: string; status: StudentStatus };
  /** `phones` are every number of the family, the main one first. */
  guardian: { id: string; tz: string; phones: readonly string[] };
  finished: SubscriptionView;
  /** The later live packages, never the own one. */
  after: readonly SubscriptionView[];
  /** The package made for the link, found by its request id: it may not be attached yet. */
  own: SubscriptionView | null;
  paused: boolean;
  /** A lesson has ended, and nobody said yet whether the child came. */
  lessonOpen: boolean;
  optedOut: boolean;
  /** A photo or PDF around the last lesson that no later payment answers. */
  receiptWaiting: boolean;
  /** A renewal message that went out since the last lesson, and whom it names. */
  written: 'this_child' | 'unclear' | null;
  /** What the family wrote in words since the last lesson, and no later payment answers. */
  said: 'paid' | 'no' | null;
  /** The office wrote to the family since the row last changed. */
  staffWrote: boolean;
}

/** What the family said since the row last changed; only a text says where to answer. */
export type Answer =
  | { kind: 'text'; phone: string; line: 'chat' | 'notifications'; at: string }
  | { kind: 'stop' | 'file' | 'paid' | 'no' | 'voice' };

/** held_back: refused by Meta with 131049, so another message may still pass. */
export type Arrival = 'pending' | 'arrived' | 'held_back' | 'failed';

export interface StepInput {
  row: RenewalRow;
  facts: RenewalFacts;
  verdict: RenewalVerdict;
  link: Pick<LinkRow, 'status' | 'expires_at' | 'processing'> | null;
  sent: { link: Arrival | null; notice: Arrival | null; reply: Arrival | null };
  /** The link's message has not left yet: it can still be called back. */
  isLinkQueued: boolean;
  answer: Answer | null;
  mode: RenewalMode;
  now: Date;
}

export type Step =
  | { do: 'wait' | 'forget' | 'send_link' | 'send_notice' | 'back_to_link' }
  | { do: 'tell'; why: RenewalWhy }
  | { do: 'send_reply'; to: Extract<Answer, { kind: 'text' }> }
  | { do: 'close'; why: string; tell?: RenewalWhy };

/**
 * ended: nobody can pay the link any more. package_stays: the same, but its unpaid package still
 * stands. busy: nothing was changed, because a payment is under way or Stripe cannot be reached.
 */
export type LinkEnd = Awaited<ReturnType<LinkCancel['close']>>;

/** The link's message: the values of the template, and the text they make. */
export interface RenewalLinkText {
  params: TemplateParams;
  body: string;
}
