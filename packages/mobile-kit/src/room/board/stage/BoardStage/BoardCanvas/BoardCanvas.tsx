import Svg, { Path, Rect } from 'react-native-svg';
import { BOARD_SIZE } from '@ab/client-core/board';
import { useTheme } from '../../../../../theme';
import { strokeInk } from '../../board-ink';
import { strokePath, strokeWidth } from '../board-paths';
import type { BoardCanvasProps } from './BoardCanvas.types';

const VIEW_BOX = `0 0 ${BOARD_SIZE.width} ${BOARD_SIZE.height}`;

/** The paper and every stroke in order, on the web canvas' own 1600×900 grid, scaled to fit. */
export function BoardCanvas({ strokes }: BoardCanvasProps) {
  const { color } = useTheme();
  return (
    <Svg width="100%" height="100%" viewBox={VIEW_BOX} pointerEvents="none">
      <Rect x={0} y={0} width={BOARD_SIZE.width} height={BOARD_SIZE.height} fill={color.raised} />
      {strokes.map((s) => (
        <Path
          key={s.id}
          testID={`board-stroke-${s.id}`}
          d={strokePath(s)}
          stroke={strokeInk(s, color)}
          strokeWidth={strokeWidth(s)}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      ))}
    </Svg>
  );
}
