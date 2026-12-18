import { useTheme } from '../../../../../theme';
import { StatusChip } from '../../../../feedback/StatusChip';
import { ListRow } from '../../../../layout/ListRow';
import { Chevron } from '../../../../primitives/Chevron';
import type { DayTimeRowProps } from './DayTimeRow.types';
import { TimeSheet } from './TimeSheet';
import { useDayTimeRow } from './use-day-time-row';

/** One picked day: its time and how free it is; a tap opens the day's time sheet. */
export function DayTimeRow(props: DayTimeRowProps) {
  const { color } = useTheme();
  const v = useDayTimeRow(props);
  return (
    <>
      <ListRow
        title={v.title}
        tags={<StatusChip {...v.status} size="sm" />}
        trailing={<Chevron to="next" color={color.ink3} />}
        onPress={v.show}
        accessibilityHint={v.sheetTitle}
      />
      <TimeSheet
        open={v.open}
        onClose={v.hide}
        title={v.sheetTitle}
        row={props.row}
        ctx={props.ctx}
        onPick={v.pick}
      />
    </>
  );
}
