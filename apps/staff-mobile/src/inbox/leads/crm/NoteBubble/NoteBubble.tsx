import { View } from 'react-native';
import { AppText, shape, space, type, useTheme } from '@ab/mobile-kit';
import type { NoteBubbleProps } from './NoteBubble.types';
import { useNoteBubble } from './use-note-bubble';

/** An internal note in the chat's timeline: full width, its own tone; never selectable or sent. */
export function NoteBubble(props: NoteBubbleProps) {
  const { color } = useTheme();
  const note = useNoteBubble(props);
  return (
    <View
      testID={`note-${props.note.id}`}
      accessible
      accessibilityLabel={`${note.spoken}: ${note.body}`}
      style={{
        marginHorizontal: space[3],
        padding: space[2],
        gap: space[1],
        borderRadius: shape.radius.lg,
        borderWidth: shape.stroke.thin,
        borderStyle: 'dashed',
        borderColor: color.goldSoft,
        backgroundColor: color.actSoft,
      }}
    >
      <AppText style={{ fontFamily: type.ui[600], fontSize: type.size['2xs'], color: color.act }}>
        {note.label}
      </AppText>
      <AppText style={{ fontSize: type.size.base, color: color.ink }}>{note.body}</AppText>
      <AppText style={{ fontSize: type.size['2xs'], color: color.ink3 }}>{note.meta}</AppText>
    </View>
  );
}
