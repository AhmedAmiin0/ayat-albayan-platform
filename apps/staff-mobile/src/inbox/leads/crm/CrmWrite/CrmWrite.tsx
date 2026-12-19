import type { CrmWriteProps } from './CrmWrite.types';
import { NoteComposer } from './NoteComposer';
import { useCrmWrite } from './use-crm-write';

/** Reply or internal note under the chat; nothing in a preview (read only). */
export function CrmWrite({ thread, children }: CrmWriteProps) {
  const write = useCrmWrite({ thread });
  if (write.readOnly) return null;
  if (write.noting) return <NoteComposer id={write.id} tabs={write.tabs} />;
  return children(write.tabs);
}
