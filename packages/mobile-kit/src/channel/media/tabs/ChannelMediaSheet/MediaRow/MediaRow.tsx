import { Image, Pressable, View } from 'react-native';
import { IconLine } from '../../../../../chat-ui/icons/icon-line';
import { type, useTheme } from '../../../../../theme';
import { AppText } from '../../../../../ui/primitives/AppText';
import { mediaRowView, ROW_STYLE as S } from './media-row.helpers';
import type { MediaRowProps } from './MediaRow.types';

/** A group's heading, or one saved item: its thumbnail or glyph, its name, «from the lesson». */
export function MediaRow(p: MediaRowProps) {
  const { color } = useTheme();
  const { heading, item, path, fromLesson, open, label } = mediaRowView(p);
  if (!item || !path) {
    return (
      <View style={S.head}>
        <AppText accessibilityRole="header" style={{ color: color.ink3, fontSize: type.size.xs }}>
          {heading}
        </AppText>
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole={open ? 'link' : 'text'}
      accessibilityLabel={label}
      disabled={!open}
      onPress={open}
      style={S.item}
    >
      {item.tab === 'photos' && item.url ? (
        <Image source={{ uri: item.url }} style={[S.thumb, { backgroundColor: color.sunk }]} />
      ) : (
        <IconLine color={color.lapis} d={path} />
      )}
      <View style={S.words}>
        <AppText numberOfLines={1} style={{ color: color.ink, fontSize: type.size.sm }}>
          {item.title}
        </AppText>
        {fromLesson ? (
          <AppText style={{ color: color.ink3, fontSize: type.size.xs }}>{fromLesson}</AppText>
        ) : null}
      </View>
    </Pressable>
  );
}
