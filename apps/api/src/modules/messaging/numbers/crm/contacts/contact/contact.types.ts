import type { CrmContactRowParts } from '@/modules/messaging/numbers/crm/contacts/access';
import type {
  CrmContactChatRecord,
  CrmContactNoteRecord,
  CrmStudentRecord,
} from '@/modules/messaging/numbers/crm/contacts/store';

/** Everything GET /crm/contacts/:id is built from, read in a few batched rounds. */
export interface CrmDetailParts {
  row: CrmContactRowParts;
  values: { field_id: string; value: string }[];
  chats: CrmContactChatRecord[];
  notes: CrmContactNoteRecord[];
  students: CrmStudentRecord[];
  people: ReadonlyMap<string, string>;
  inboxOn: boolean;
  /** The inbox is on and the viewer holds inbox.notes: only then are the notes read. */
  notesOn: boolean;
  serverNow: string;
}
