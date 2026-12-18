import { penColor, type PenColor, type Stroke } from '@ab/shared/board';
import { z } from 'zod';
import type { Palette } from '../../../theme';

/** The web's pen tokens in the phone palette (the same catalog colours under the app's names). */
const PEN_INK = z
  .record(penColor, z.enum(['ink', 'lapis', 'bad', 'act', 'gold']))
  .readonly()
  .decode({ ink: 'ink', lapis: 'lapis', cinnabar: 'bad', saffron: 'act', gold: 'gold' });

export const penInk = (pen: PenColor, color: Palette): string => color[PEN_INK[pen]];

/** The eraser paints with the paper, as on the web, so it also erases in the board video. */
export const strokeInk = (stroke: Stroke, color: Palette): string =>
  stroke.erase ? color.raised : penInk(stroke.color, color);
