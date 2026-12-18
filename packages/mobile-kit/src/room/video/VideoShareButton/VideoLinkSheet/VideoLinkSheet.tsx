import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Button, Field, Notice, Sheet } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import type { VideoLinkSheetProps } from './VideoLinkSheet.types';
import { useVideoLinkSheet } from './use-video-link-sheet';

const V = t.classroom.video;

/** The paste box: a link, what it will play, and «تشغيل للجميع» once it is supported. */
export function VideoLinkSheet(props: VideoLinkSheetProps) {
  const { color } = useTheme();
  const s = useVideoLinkSheet(props);
  return (
    <Sheet
      open={props.open}
      onClose={props.onClose}
      label={V.dialogTitle}
      title={V.dialogTitle}
      testID="video-link-sheet"
    >
      <View style={{ gap: space[3] }}>
        <Field
          label={V.linkLabel}
          ltr
          value={s.text}
          onChangeText={s.setText}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="https://"
          testID="video-link"
        />
        <AppText style={{ fontSize: type.size.xs, color: color.ink3 }}>{V.linkHint}</AppText>
        {s.refused ? <Notice message={V.unsupported} /> : null}
        {s.preview ? (
          <AppText testID="video-preview" style={{ fontSize: type.size.sm, color: color.ink }}>
            {s.preview}
          </AppText>
        ) : null}
        <Button label={V.start} disabled={!s.source} onPress={s.start} />
        <Button variant="ghost" label={V.cancel} onPress={props.onClose} />
      </View>
    </Sheet>
  );
}
