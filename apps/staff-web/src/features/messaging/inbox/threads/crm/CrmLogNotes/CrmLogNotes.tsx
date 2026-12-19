import { CrmNotesContext } from '@/features/messaging/inbox/threads/crm/crm-inbox-context';
import type { CrmLogNotesProps } from './CrmLogNotes.types';
import { useCrmLogNotes } from './use-crm-log-notes';

/** Hands the chat's internal notes to its log, which merges them in by time. */
export function CrmLogNotes(props: CrmLogNotesProps) {
  const notes = useCrmLogNotes(props);
  return <CrmNotesContext value={notes}>{props.children}</CrmNotesContext>;
}
