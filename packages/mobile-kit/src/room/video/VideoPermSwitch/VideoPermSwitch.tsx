import { t } from '../../../lib/i18n/i18n';
import { AppText, SwitchRow } from '../../../ui';
import { type, useTheme } from '../../../theme';
import type { VideoPermSwitchProps } from './VideoPermSwitch.types';
import { useVideoPermSwitch } from './use-video-perm-switch';

/** A row of the people sheet: the student may play a video for everyone (docs/78). */
export function VideoPermSwitch(props: VideoPermSwitchProps) {
  const { color } = useTheme();
  const p = useVideoPermSwitch(props);
  if (!p.shown) return null;
  return (
    <SwitchRow
      label={t.classroom.video.perm}
      value={p.checked}
      onChange={p.allow}
      testID="video-perm"
    >
      {props.group ? (
        <AppText style={{ fontSize: type.size.xs, color: color.ink3 }}>
          {t.classroom.video.permAll}
        </AppText>
      ) : null}
    </SwitchRow>
  );
}
