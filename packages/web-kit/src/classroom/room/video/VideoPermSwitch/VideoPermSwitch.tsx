import { Switch } from '@ab/web-kit/components/ui/toggle/Switch';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { VideoPermSwitchProps } from './VideoPermSwitch.types';
import { useVideoPermSwitch } from './use-video-perm-switch';

/** A row of the people sheet: the student may play a video for everyone (docs/78). */
export function VideoPermSwitch(props: VideoPermSwitchProps) {
  const p = useVideoPermSwitch(props);
  if (!p.shown) return null;
  return (
    <div className="flex min-h-11 w-full items-center justify-between gap-3 text-sm text-ink">
      <span id={p.labelId}>
        {t.classroom.video.perm}
        {props.group && (
          <span className="block text-xs text-ink-3">{t.classroom.video.permAll}</span>
        )}
      </span>
      <Switch
        labelledBy={p.labelId}
        testId="video-perm"
        words={p.words}
        checked={p.checked}
        onCheckedChange={p.allow}
      />
    </div>
  );
}
