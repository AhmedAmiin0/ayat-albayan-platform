import { mushafTool, type MushafTool, type MushafWordView } from '@ab/client-core/mushaf';
import { markKind } from '@ab/shared';
import type { TextStyle, ViewStyle } from 'react-native';
import { z } from 'zod';
import { shape, space, type Palette } from '../../../theme';

const tone = z.enum(['bad', 'badSoft', 'act', 'actSoft', 'read', 'neutralSoft', 'okSoft']);
const markLook = z.object({
  tint: tone,
  line: tone,
  style: z.enum(['solid', 'dashed', 'dotted']),
});

// Each mark kind has its own underline style as well as its tint, so no kind rests on colour alone
// (docs/73 canvas: mistake solid, tajweed dashed, note dotted).
const MARK_LOOK = z
  .record(markKind, markLook)
  .readonly()
  .decode({
    mistake: { tint: 'badSoft', line: 'bad', style: 'solid' },
    tajweed: { tint: 'actSoft', line: 'act', style: 'dashed' },
    note: { tint: 'neutralSoft', line: 'read', style: 'dotted' },
  });

const swatchTone = z.enum(['badSoft', 'actSoft', 'neutralSoft', 'okSoft', 'page', 'lapisWash']);

const TOOL_SWATCH = z.record(mushafTool, swatchTone).readonly().decode({
  mistake: 'badSoft',
  tajweed: 'actSoft',
  note: 'neutralSoft',
  shade: 'okSoft',
  erase: 'page',
  point: 'lapisWash',
});

const shadeOf = (view: MushafWordView, color: Palette): TextStyle =>
  view.shaded ? { backgroundColor: color.okSoft } : {};

const pointerOf = (view: MushafWordView, color: Palette): TextStyle =>
  view.pointer === null ? {} : { color: color.lapis };

function markOf(view: MushafWordView, color: Palette): TextStyle {
  if (view.mark === null) return {};
  const look = MARK_LOOK[view.mark];
  return {
    backgroundColor: color[look.tint],
    textDecorationLine: 'underline',
    textDecorationStyle: look.style,
    textDecorationColor: color[look.line],
  };
}

/** A word's tint and line: the shade under, a mark over it, the pointer's colour on the text. */
export const wordStyle = (view: MushafWordView, color: Palette): TextStyle => ({
  ...shadeOf(view, color),
  ...markOf(view, color),
  ...pointerOf(view, color),
});

/** The swatch's box beside a legend entry or a marks list row. */
export const SWATCH_BOX: ViewStyle = {
  width: space[3],
  height: space[3],
  borderRadius: shape.radius.xs,
};

/** The small square beside a tool, a legend entry or a marks list row. */
export const toolSwatch = (tool: MushafTool, color: Palette): ViewStyle => ({
  backgroundColor: color[TOOL_SWATCH[tool]],
  borderColor: color.ruleStrong,
});
