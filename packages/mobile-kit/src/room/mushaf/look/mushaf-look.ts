import { mushafTool, type MushafTool, type MushafWordView } from '@ab/client-core/mushaf';
import { markKind, type MarkKind } from '@ab/shared';
import type { TextStyle, ViewStyle } from 'react-native';
import { z } from 'zod';
import { shape, space, type, type Palette } from '../../../theme';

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

const lineOf = (kind: MarkKind, color: Palette): TextStyle => ({
  textDecorationLine: 'underline',
  textDecorationStyle: MARK_LOOK[kind].style,
  textDecorationColor: color[MARK_LOOK[kind].line],
});

/** A word marked with `kind`: its tint under it and the kind's own underline style. */
export const kindStyle = (kind: MarkKind, color: Palette): TextStyle => ({
  backgroundColor: color[MARK_LOOK[kind].tint],
  ...lineOf(kind, color),
});

/** One marked letter: its ink and underline only, so the word around it keeps its joins. */
export const letterStyle = (kind: MarkKind, color: Palette): TextStyle => ({
  color: color[MARK_LOOK[kind].line],
  ...lineOf(kind, color),
});

const markOf = (view: MushafWordView, color: Palette): TextStyle =>
  view.mark === null ? {} : kindStyle(view.mark, color);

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

// Android draws every text underline solid, so each kind also carries a sign after its word.
const MARK_SIGN = z.record(markKind, z.string()).readonly().decode({
  mistake: '×',
  tajweed: '≈',
  note: '!',
});

export const markSign = (kind: MarkKind): string => MARK_SIGN[kind];

/** The sign after a marked word: the kind's line colour, in the bold UI face. */
export const signStyle = (kind: MarkKind, color: Palette): TextStyle => ({
  color: color[MARK_LOOK[kind].line],
  fontFamily: type.ui[700],
  fontSize: type.size.sm,
});

/** The pointer's name beside the word it points at. */
export const tagStyle = (color: Palette): TextStyle => ({
  color: color.onLapis,
  backgroundColor: color.lapisFill,
  fontFamily: type.ui[600],
  fontSize: type.size['2xs'],
});

/** A legend or list swatch: a mark kind's swatch has its own underline style beneath it. */
export const kindSwatch = (kind: MarkKind, color: Palette): ViewStyle => ({
  ...toolSwatch(kind, color),
  borderBottomWidth: shape.stroke.bold,
  borderBottomColor: color[MARK_LOOK[kind].line],
  borderStyle: MARK_LOOK[kind].style,
});
