import { Pressable, View } from 'react-native';
import { t, shape, type, useTheme, AppText } from '@ab/mobile-kit';
import { DownloadLink } from '@/inbox/messages/copy-download/DownloadLink';
import { MediaNote } from '@/inbox/messages/photo/MediaNote';
import type { FileOpenerProps } from './FileOpener.types';
import { useFileOpener } from './use-file-opener';

/**
 * Asked only on the tap (W6): the file opens in the phone's viewer. HEIC, and a PDF the preview
 * cannot show (PdfPreview's fallback on a 4xx: no preview, a bad request).
 */
export function FileOpener(props: FileOpenerProps) {
  const { color } = useTheme();
  const { small, ended, failed, busy, label, open } = useFileOpener(props);
  if (ended) return <MediaNote text={ended} />;
  return (
    <View style={{ gap: 2 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ busy, disabled: busy }}
        disabled={busy}
        onPress={open}
        style={{ minHeight: shape.control.touch, justifyContent: 'center' }}
      >
        <AppText
          style={{
            fontFamily: type.ui[600],
            fontSize: type.size.sm,
            lineHeight: type.lineHeight(type.size.sm),
            color: color.lapis,
            textDecorationLine: 'underline',
          }}
        >
          {busy ? t.common.loading : label}
        </AppText>
      </Pressable>
      {props.message.media_name ? (
        <AppText style={small}>{props.message.media_name}</AppText>
      ) : null}
      <DownloadLink message={props.message} phone={props.phone} />
      {failed ? (
        <AppText accessibilityRole="alert" style={small}>
          {t.common.error}
        </AppText>
      ) : null}
    </View>
  );
}
