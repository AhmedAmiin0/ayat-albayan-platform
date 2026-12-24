import type { TimedItem } from '@ab/schedule';
import { shape, space, useTheme } from '../../../../../theme';
import { t } from '../../../../../lib/i18n/i18n';
import { whenPressed } from '../../calendar-look';
import { cellLabel, moreText } from './month-cell.helpers';
import type { MonthCellProps } from './MonthCell.types';

/** The day's spoken name, its open hint, its «+n» and its pressable frame. */
export function useMonthCell<L extends TimedItem>({ cell, day, text, size }: MonthCellProps<L>) {
  const { color } = useTheme();
  return {
    label: cellLabel(cell, { day, text }),
    hint: t.scheduleViews.openDay.replace('{date}', day.spoken),
    more: cell.more > 0 ? moreText(cell.more) : null,
    ink: cell.inMonth ? color.ink : color.ink3,
    style: whenPressed(
      {
        flex: 1,
        minHeight: Math.max(size.head + size.row, shape.control.touch),
        paddingHorizontal: space[1] / 2,
        paddingTop: space[1] / 2,
        borderTopWidth: shape.stroke.thin,
        borderColor: color.rule,
        backgroundColor: cell.inMonth ? 'transparent' : color.sunk,
      },
      color.lapisWash,
    ),
  };
}
