import { Linking, Pressable } from 'react-native';
import { t, type, useTheme, AppText } from '@ab/mobile-kit';
import type { MediaLineProps } from '@/inbox/messages/components/MessageBubble/MessageBubble.types';

/** A file line: a link to the signed URL once the API has the file, else its kind and why not. */
export function MediaLine({ label, url, file }: MediaLineProps) {
  const { color } = useTheme();
  const style = {
    fontFamily: type.ui[600],
    fontSize: type.size.sm,
    lineHeight: type.lineHeight(type.size.sm),
    color: url ? color.lapis : color.ink2,
    textDecorationLine: url ? ('underline' as const) : ('none' as const),
  };
  if (!url)
    return (
      <AppText style={style}>{file ? `${label} · ${t.inbox.mediaNotDownloaded}` : label}</AppText>
    );
  return (
    <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(url)}>
      <AppText style={style}>{label}</AppText>
    </Pressable>
  );
}
