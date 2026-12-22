import { lastWriteError } from '@/inbox/leads/crm/contacts/contact-errors';
import { TONES } from './tag-rows';
import type { TagFormProps } from './TagForm/TagForm.types';
import type { TagDraft, WriteState } from './TagsScreen.types';

interface FormAsk {
  draft: TagDraft;
  write: WriteState;
  editing: boolean;
  onSave: () => void;
  onCancel: () => void;
}

/** A tag form's props from its draft and its write. */
export const formOf = ({ draft, write, ...rest }: FormAsk): TagFormProps => ({
  ...rest,
  name: draft.name,
  onName: draft.setName,
  tones: TONES,
  tone: String(draft.tone),
  onTone: (v: string) => draft.setTone(Number(v)),
  busy: write.isPending,
  error: lastWriteError([write]),
});
