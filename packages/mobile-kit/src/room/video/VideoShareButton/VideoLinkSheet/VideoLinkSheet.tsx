import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Button, ErrorLine, Field, Sheet } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import type { VideoLinkSheetProps } from './VideoLinkSheet.types';
import { useVideoLinkSheet } from './use-video-link-sheet';

/** The paste box: a link, what it will play, and «Play for everyone» once it is supported. */
export function VideoLinkSheet(props: VideoLinkSheetProps) {
  const { color } = useTheme();
  const s = useVideoLinkSheet(props);
  return (
    <Sheet
      open={props.open}
      onClose={props.onClose}
      label={t.classroom.video.dialogTitle}
      title={t.classroom.video.dialogTitle}
      testID="video-link-sheet"
    >
      <View style={{ gap: space[3] }}>
        <Field
          label={t.classroom.video.linkLabel}
          ltr
          value={s.text}
          onChangeText={s.setText}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="https://"
          testID="video-link"
          accessibilityHint={t.classroom.video.linkHint}
          onBlur={s.leave}
        />
        <AppText style={{ fontSize: type.size.xs, color: color.ink3 }}>
          {t.classroom.video.linkHint}
        </AppText>
        {s.refused ? <ErrorLine message={t.classroom.video.unsupported} /> : null}
        {s.preview ? (
          <AppText testID="video-preview" style={{ fontSize: type.size.sm, color: color.ink }}>
            {s.preview}
          </AppText>
        ) : null}
        <Button label={t.classroom.video.start} disabled={!s.source} onPress={s.start} />
        <Button variant="ghost" label={t.classroom.video.cancel} onPress={props.onClose} />
      </View>
    </Sheet>
  );
}
