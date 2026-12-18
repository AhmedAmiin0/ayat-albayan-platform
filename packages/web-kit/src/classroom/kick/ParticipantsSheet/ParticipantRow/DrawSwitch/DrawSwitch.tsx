import { Switch } from '@ab/web-kit/components/ui/toggle/Switch';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { DrawSwitchProps } from './DrawSwitch.types';
import { coveredByAll, drawsNow, showsDrawSwitch } from './draw-switch.helpers';

/** The per-person board writing row of the people sheet (the board's `allow` message). */
export function DrawSwitch(props: DrawSwitchProps) {
  const all = coveredByAll(props);
  if (!showsDrawSwitch(props)) return null;
  return (
    <span className="flex w-full items-center justify-between gap-2 text-sm text-ink-2">
      <span>{t.classroom.board.drawRow}</span>
      <Switch
        checked={drawsNow(props)}
        disabled={all}
        label={t.classroom.board.drawRowOf.replace('{name}', props.tile.name)}
        words={{
          on: all ? t.classroom.board.drawAll : t.classroom.board.drawOn,
          off: t.classroom.board.drawOff,
        }}
        onCheckedChange={(on) => props.board.allowDrawer(props.tile.identity, on)}
      />
    </span>
  );
}
