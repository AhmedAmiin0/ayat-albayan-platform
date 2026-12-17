import { markKind } from '@ab/shared';
import { mushafTool } from '@ab/client-core/mushaf';
import { z } from 'zod';

// Each mark kind has its own underline style as well as its tint, so no kind rests on colour alone
// (docs/73 canvas: mistake solid, tajweed dashed, note dotted).
export const MARK_LOOK = z.record(markKind, z.string()).readonly().decode({
  mistake: 'border-danger border-solid bg-danger-soft',
  tajweed: 'border-act border-dashed bg-act-soft',
  note: 'border-read border-dotted bg-neutral-soft',
});

export const SHADED_LOOK = 'bg-ok-soft';

/** The swatch beside each tool, the marks list rows and the legend. */
export const TOOL_SWATCH = z.record(mushafTool, z.string()).readonly().decode({
  mistake: MARK_LOOK.mistake,
  tajweed: MARK_LOOK.tajweed,
  note: MARK_LOOK.note,
  shade: `border-transparent ${SHADED_LOOK}`,
  erase: 'border-rule-strong bg-page',
  point: 'border-lapis bg-lapis-wash',
});
