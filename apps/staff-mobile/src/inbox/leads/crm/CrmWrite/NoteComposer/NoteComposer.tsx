import { View } from 'react-native';
import {
  AppText,
  Button,
  ChatComposer,
  ErrorLine,
  IconButton,
  space,
  t,
  type,
  useTheme,
} from '@ab/mobile-kit';
import { MentionSheet } from './MentionSheet';
import type { NoteComposerProps } from './NoteComposer.types';
import { useNoteComposer } from './use-note-composer';

/** An internal note: for the team only, with @ mentions; never sent to the contact. */
export function NoteComposer(props: NoteComposerProps) {
  const { color } = useTheme();
  const note = useNoteComposer(props);
  return (
    <View testID="note-composer" style={{ gap: space[1], paddingBottom: space[2] }}>
      {note.error ? <ErrorLine message={note.error} /> : null}
      <ChatComposer
        text={note.text}
        tabs={props.tabs}
        fullTitle={t.crm.inbox.notes.label}
        send={note.send}
        above={
          <AppText style={{ fontSize: type.size['2xs'], color: color.act }}>
            {t.crm.inbox.notes.excluded}
          </AppText>
        }
        tools={
          note.mention ? (
            <IconButton label={t.crm.inbox.screen.mention} onPress={note.mention}>
              <AppText style={{ fontFamily: type.ui[700], color: color.act }}>@</AppText>
            </IconButton>
          ) : null
        }
        action={
          <Button
            label={t.crm.inbox.notes.save}
            onPress={note.send.onSend}
            disabled={note.send.disabled}
          />
        }
      />
      <MentionSheet {...note.sheet} />
    </View>
  );
}
