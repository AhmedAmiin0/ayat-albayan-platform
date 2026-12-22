import { View } from 'react-native';
import { AppText, Button, IconButton, space, t, type, useTheme } from '@ab/mobile-kit';
import type { NoteActionsProps } from './NoteActions.types';

/**
 * The @ and the save button side by side at the tools row's end. The row is inset from the box's
 * rounded border and may shrink, so the text button (wider than the round send it replaces)
 * never runs over the border.
 */
export function NoteActions({ send, mention }: NoteActionsProps) {
  const { color } = useTheme();
  return (
    <View
      testID="note-actions"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[1],
        flexShrink: 1,
        paddingEnd: space[1],
        paddingVertical: space[1],
      }}
    >
      {mention === null ? null : (
        <IconButton label={t.crm.inbox.screen.mention} onPress={mention}>
          <AppText style={{ fontFamily: type.ui[700], color: color.act }}>@</AppText>
        </IconButton>
      )}
      <View testID="note-save" style={{ flexShrink: 1 }}>
        <Button label={t.crm.inbox.notes.save} onPress={send.onSend} disabled={send.disabled} />
      </View>
    </View>
  );
}
