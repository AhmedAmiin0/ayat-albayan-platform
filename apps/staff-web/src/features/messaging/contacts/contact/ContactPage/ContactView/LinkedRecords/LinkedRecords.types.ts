import type { RecordRef } from '@/features/messaging/contacts/contact/RecordLink';

export interface LinkedRecordsProps {
  records: readonly { ref: RecordRef; label: string }[];
  linked: boolean;
}
