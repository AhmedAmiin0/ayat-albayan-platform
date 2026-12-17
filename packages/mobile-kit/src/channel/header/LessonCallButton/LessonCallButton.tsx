import { View } from 'react-native';
import { ICON_PATHS } from '../../../chat-ui/icons/card-paths';
import { IconLine } from '../../../chat-ui/icons/icon-line';
import { t } from '../../../lib/i18n/i18n';
import { type, useTheme } from '../../../theme';
import { AppText } from '../../../ui/primitives/AppText';
import { Button } from '../../../ui/primitives/Button';
import { LIVE_BAR as S } from '../live-bar.styles';
import type { LessonCallButtonProps } from './LessonCallButton.types';
import { useLessonCallButton } from './use-lesson-call-button';

/**
 * The chat's call (docs/72 Part 7 item 3): open inside the lesson window; outside it the button
 * stays visible but disabled, with the next lesson's time beside it and as its hint.
 */
export function LessonCallButton(p: LessonCallButtonProps) {
  const { color } = useTheme();
  const { label, note, disabled, press } = useLessonCallButton(p);
  return (
    <View
      testID="lesson-call"
      style={[S.shell, { backgroundColor: color.sunk, borderColor: color.rule }]}
    >
      <View style={S.words}>
        {note ? (
          <AppText style={{ color: color.ink2, fontFamily: type.ui[500], fontSize: type.size.xs }}>
            {note}
          </AppText>
        ) : null}
      </View>
      <View style={S.action}>
        <Button
          label={label}
          variant="secondary"
          disabled={disabled}
          accessibilityHint={note ?? t.lessonLive.call.hint}
          icon={(ink) => <IconLine color={ink} size={18} d={ICON_PATHS.video} />}
          onPress={press}
        />
      </View>
    </View>
  );
}
