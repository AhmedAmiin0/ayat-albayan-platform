import type { StandInRow } from '@ab/client-core';
import { Dialog } from '@ab/web-kit';
import { ByName } from './ByName';
import { FitList } from './FitList';
import type { StandInPickerProps } from './StandInPicker.types';
import { useStandInPicker } from './use-stand-in-picker';

/** Who the rule allows, best first, then any name; the choice is saved with the others. */
export function StandInPicker<Row extends StandInRow>(props: StandInPickerProps<Row>) {
  const v = useStandInPicker(props);
  return (
    <Dialog title={v.title} description={v.when} onClose={props.onClose}>
      <div className="grid gap-6">
        {props.note && <p className="text-sm text-ink-2">{props.note}</p>}
        <FitList row={props.row} onPick={v.pick} />
        {v.byName && <ByName row={props.row} onPick={v.pick} />}
      </div>
    </Dialog>
  );
}
