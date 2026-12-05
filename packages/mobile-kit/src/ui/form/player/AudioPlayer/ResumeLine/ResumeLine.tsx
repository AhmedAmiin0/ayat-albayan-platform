import { Pressable, View } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { space } from '../../../../../theme';
import { AppText } from '../../../../primitives/AppText';
import type { ResumeLineProps } from './ResumeLine.types';
import { useResumeLine } from './use-resume-line';

/** «Resumes from 1:20» and a start-over link, above the bar while a saved stop is in play. */
export function ResumeLine(props: ResumeLineProps) {
  const view = useResumeLine(props);
  if (!view.shown) return null;
  return (
    <View style={view.row}>
      <AppText style={view.note}>{view.label}</AppText>
      <Pressable accessibilityRole="button" onPress={props.onStartOver} hitSlop={space[2]}>
        <AppText style={view.link}>{t.audioPlayer.startOver}</AppText>
      </Pressable>
    </View>
  );
}
