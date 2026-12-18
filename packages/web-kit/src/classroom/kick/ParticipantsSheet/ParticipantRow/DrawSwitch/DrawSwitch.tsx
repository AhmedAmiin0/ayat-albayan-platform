import { Switch } from '@ab/web-kit/components/ui/toggle/Switch';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { DrawSwitchProps } from './DrawSwitch.types';
import { coveredByAll, drawsNow, showsDrawSwitch } from './draw-switch.helpers';

const B = t.classroom.board;

/** The per-person board writing row of the people sheet (the board's `allow` message). */
export function DrawSwitch(props: DrawSwitchProps) {
  if (!showsDrawSwitch(props)) return null;
  const all = coveredByAll(props);
  return (
    <span className="flex w-full items-center justify-between gap-2 text-sm text-ink-2">
      <span>{B.drawRow}</span>
      <Switch
        checked={drawsNow(props)}
        disabled={all}
        label={B.drawRowOf.replace('{name}', props.tile.name)}
        words={{ on: all ? B.drawAll : B.drawOn, off: B.drawOff }}
        onCheckedChange={(on) => props.board.allowDrawer(props.tile.identity, on)}
      />
    </span>
  );
}
