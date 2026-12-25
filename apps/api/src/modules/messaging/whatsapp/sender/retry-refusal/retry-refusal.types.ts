import type { LessonStatus } from '@ab/catalog';
import type { MessageRow } from '@/modules/messaging/whatsapp/messages/message.mapper';
import type { StaleLead } from '@/modules/messaging/whatsapp/sender/send-stale';

type RetryColumns =
  | 'id' | 'direction' | 'status' | 'line' | 'number_id' | 'error_code' | 'attempts'
  | 'media_path' | 'template_key' | 'dedup_key' | 'lesson_id' | 'lead_id' | 'expires_at'
  | 'created_by' | 'wa_message_id' | 'updated_at' | 'phone_e164' | 'origin_kind';

/** What a retry is judged on: the row with its lesson and lead (MessagesRepo.get). */
export type RetryRow = Pick<MessageRow, RetryColumns> & {
  lesson?: { starts_at: string; status: LessonStatus } | null;
  lead?: StaleLead | null;
};

export interface RetryContext {
  automaticOn: boolean;
  /** Server time of the retry. */
  now: Date;
  /** The row went out through the CRM (its number's driver, else its line's). */
  viaCrm: boolean;
}
