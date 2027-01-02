import { View } from 'react-native';
import { Note, space } from '@ab/mobile-kit';
import type { EverybodyNoteProps } from './EverybodyNote.types';
import { useEverybodyNote } from './use-everybody-note';

/** On a cancel or a move of a lesson of several students: it is for all of them (R-SCH-13). */
export function EverybodyNote(props: EverybodyNoteProps) {
  const lines = useEverybodyNote(props);
  if (lines.length === 0) return null;
  return (
    <View style={{ gap: space[1] }}>
      {lines.map((line) => (
        <Note key={line}>{line}</Note>
      ))}
    </View>
  );
}
