import { t } from '../../../../lib/i18n/i18n';
import { AppText, SwitchRow } from '../../../../ui';
import { type, useTheme } from '../../../../theme';
import { coveredByAll, drawsNow, showsDrawSwitch } from './draw-switch.helpers';
import type { DrawSwitchProps } from './DrawSwitch.types';

/** The board writing switch under a family seat in the people sheet (the `allow` message). */
export function DrawSwitch(props: DrawSwitchProps) {
  const { color } = useTheme();
  const all = coveredByAll(props);
  if (!showsDrawSwitch(props)) return null;
  return (
    <SwitchRow
      label={t.classroom.board.drawRowOf.replace('{name}', props.person.name)}
      testID={`room-draw-${props.person.identity}`}
      value={drawsNow(props)}
      disabled={all}
      onChange={(on) => props.board.store.allow(props.person.identity, on)}
    >
      {all ? (
        <AppText style={{ fontSize: type.size.xs, color: color.ink3 }}>
          {t.classroom.board.drawAll}
        </AppText>
      ) : null}
    </SwitchRow>
  );
}
