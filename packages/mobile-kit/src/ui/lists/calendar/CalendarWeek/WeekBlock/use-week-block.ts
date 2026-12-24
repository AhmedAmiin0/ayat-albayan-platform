import type { TimedItem } from '@ab/schedule';
import { useWindowDimensions } from 'react-native';
import { type, useTheme } from '../../../../../theme';
import { itemColors, itemScale } from '../../calendar-look';
import { blockFrame, touchSlop } from '../calendar-week.helpers';
import { blockFace, linesThatFit } from './week-block.helpers';
import type { WeekBlockProps } from './WeekBlock.types';

const LINE = type.lineHeight(type.size['2xs']);

/** Where the block sits, its colours, the lines that fit and its 44pt slop. */
export function useWeekBlock<L extends TimedItem>(props: WeekBlockProps<L>) {
  const { color } = useTheme();
  const { fontScale } = useWindowDimensions();
  const frame = blockFrame(props.block, props.at);
  const face = blockFace(props);
  const rows = linesThatFit(frame.height, LINE * itemScale(fontScale));
  return {
    frame,
    face,
    lines: face.lines.slice(0, rows),
    colors: itemColors(color, face.look),
    slop: touchSlop(frame.height),
  };
}
