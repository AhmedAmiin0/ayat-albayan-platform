import { View } from 'react-native';
import { ChatComposer, ErrorLine, space, t } from '@ab/mobile-kit';
import { MentionSheet } from './MentionSheet';
import { NoteActions } from './NoteActions';
import type { NoteComposerProps } from './NoteComposer.types';
import { useNoteComposer } from './use-note-composer';

/**
 * An internal note: for the team only, with @ mentions; never sent to the contact. That warning
 * is the field's placeholder, not a line of its own, so the messages keep the room.
 */
export function NoteComposer(props: NoteComposerProps) {
  const note = useNoteComposer(props);
  return (
    <View testID="note-composer" style={{ gap: space[1], paddingBottom: space[2] }}>
      {note.error ? <ErrorLine message={note.error} /> : null}
      <ChatComposer
        text={note.text}
        tabs={props.tabs}
        fullTitle={t.crm.inbox.notes.label}
        send={note.send}
        tools={null}
        action={<NoteActions send={note.send} mention={note.mention} />}
      />
      <MentionSheet {...note.sheet} />
    </View>
  );
}
