import { shape, t } from '@ab/mobile-kit';
import type { SheetLook, SheetName } from './ReplySheetFrame.types';

const LOOKS = {
  tall: { testID: 'quote-sheet', close: t.inbox.quote.close, ratio: 0.85 },
  short: { testID: 'saved-replies-sheet', close: t.savedReplies.sheetClose, ratio: 0.5 },
} satisfies Record<'tall' | 'short', SheetLook>;

/** The sheet's test id, close label and height share; a given `name` overrides the first two. */
export function sheetLook(tall: boolean, name?: SheetName): SheetLook {
  const look = LOOKS[tall ? 'tall' : 'short'];
  return { ...look, ...name };
}

/** The frame's fixed layout: the sheet sits at the bottom, under a drag grip. */
export const SHEET_LAYOUT = {
  frame: { flex: 1, justifyContent: 'flex-end' },
  grip: { alignItems: 'center', paddingTop: 10, paddingBottom: 14 },
  corner: shape.radius.lg + 4,
} as const;
