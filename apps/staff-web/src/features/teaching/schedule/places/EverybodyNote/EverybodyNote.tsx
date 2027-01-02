import type { EverybodyNoteProps } from './EverybodyNote.types';
import { useEverybodyNote } from './use-everybody-note';

/** On a cancel or a move of a lesson of several students: it is for all of them (R-SCH-13). */
export function EverybodyNote(props: EverybodyNoteProps) {
  const lines = useEverybodyNote(props);
  if (lines.length === 0) return null;
  return (
    <div className="grid gap-1 text-sm text-ink-2">
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );
}
