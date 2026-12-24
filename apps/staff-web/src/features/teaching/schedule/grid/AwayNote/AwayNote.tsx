import type { AwayNoteProps } from './AwayNote.types';
import { useAwayNote } from './use-away-note';

/** A teacher away (docs/81 §5.11): the reason is there only when the server sent it. */
export function AwayNote(props: AwayNoteProps) {
  const text = useAwayNote(props);
  return <>{text}</>;
}
