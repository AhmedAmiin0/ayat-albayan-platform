import type { Tables } from '@ab/db';
import type { SubscriptionView } from '@ab/money';
import type { SentMessage } from '@/modules/finance/stripe/renewals/plan';
import type {
  Answer,
  RenewalFacts,
  RenewalRow,
} from '@/modules/finance/stripe/renewals/renewals.types';

/** One message of a family's chats, either way, as the renewal reads it. */
export type FamilyMessage = Pick<
  Tables<'messages'>,
  | 'id'
  | 'direction'
  | 'status'
  | 'error_code'
  | 'phone_e164'
  | 'line'
  | 'created_at'
  | 'body'
  | 'template_key'
  | 'template_params'
  | 'dedup_key'
  | 'created_by'
  | 'sent_by_teacher_id'
  | 'lesson_id'
  | 'media_mime'
  | 'media_name'
  | 'interactive_payload'
>;

export type FamilyChild = Pick<Tables<'students'>, 'id' | 'name' | 'guardian_id'>;

/** What tells our renewal messages to this child from every other. */
export interface WrittenTo {
  /** The last lesson. */
  since: string;
  /** Every child of the family. */
  children: readonly FamilyChild[];
  studentId: string;
  /** The key of the link this row itself sends. */
  ownKey: string;
}

/** The child of a finished package, and who pays for it. */
export type RenewalStudent = Pick<Tables<'students'>, 'id' | 'name' | 'status'> & {
  guardian: Pick<Tables<'guardians'>, 'id' | 'tz' | 'phone_e164'>;
};

/** A renewal's payment link, as the job follows it. */
export type RenewalLink = Pick<
  Tables<'payment_links'>,
  | 'id'
  | 'client_request_id'
  | 'status'
  | 'expires_at'
  | 'processing'
  | 'subscription_id'
  | 'created_by'
  | 'token'
>;

/** The platform's own messages about one package, as far as they were queued. */
export interface OwnMessages {
  link: SentMessage | null;
  notice: SentMessage | null;
  reply: SentMessage | null;
}

export type FactsRow = Pick<RenewalRow, 'subscription_id' | 'link_id' | 'changed_at'>;

/** A finished package with its child and every package of that child, oldest first. */
export interface KnownPackage {
  row: FactsRow;
  student: RenewalStudent;
  finished: SubscriptionView;
  packages: readonly SubscriptionView[];
  /** The last lesson; when it was found for a package that has none here. */
  endedAt: string;
}

/** What the batched reads answered, for every package of the run at once. */
export interface FactSources {
  ownIds: ReadonlyMap<string, string>;
  /** By guardian, the main one first. */
  phones: ReadonlyMap<string, readonly string[]>;
  children: readonly FamilyChild[];
  paused: ReadonlySet<string>;
  openLessons: ReadonlySet<string>;
  stopped: ReadonlySet<string>;
  messages: readonly FamilyMessage[];
  paymentTimes: ReadonlyMap<string, readonly string[]>;
}

export interface FactsWithMessages {
  facts: RenewalFacts;
  /** The family's messages on all its numbers, oldest first. */
  messages: readonly FamilyMessage[];
}

/** Everything the job asks about one open row. */
export interface RenewalCase {
  facts: RenewalFacts;
  /** Null before it is made. */
  link: RenewalLink | null;
  sent: OwnMessages;
  /** A person sent the link's address to the family. */
  isPassedOn: boolean;
  /** What the family said since the row last changed. */
  answer: Answer | null;
}
