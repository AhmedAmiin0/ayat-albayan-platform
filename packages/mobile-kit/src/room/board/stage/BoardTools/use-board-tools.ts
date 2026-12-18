import { PEN_COLORS, type PenColor } from '@ab/shared/board';
import { t } from '../../../../lib/i18n/i18n';
import { useTheme } from '../../../../theme';
import { penInk } from '../board-ink';
import type { BoardToolsProps } from './BoardTools.types';

const B = t.classroom.board;

/** The pen colours, the eraser, undo; the staff also clear and close the board for everyone. */
export function useBoardTools({ phone }: BoardToolsProps) {
  const { color } = useTheme();
  const { board } = phone;
  const { store } = board;
  const eraser = board.tool === 'eraser';
  return {
    canDraw: board.canDraw,
    canManage: board.canManage,
    picker: {
      eraser,
      pens: PEN_COLORS.map((pen) => ({
        pen,
        ink: penInk(pen, color),
        label: B.color.replace('{name}', B.colors[pen]),
        selected: !eraser && board.color === pen,
      })),
      pick: (pen: PenColor) => store.setColor(pen),
      erase: () => store.setTool('eraser'),
    },
    undo: () => store.undo(),
    clear: () => store.clear(),
    close: () => store.setOpen(false),
  };
}
