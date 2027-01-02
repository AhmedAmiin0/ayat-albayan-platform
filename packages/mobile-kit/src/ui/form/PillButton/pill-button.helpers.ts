import { toneColors } from '../../feedback/StatusChip';
import type { FilterPill, Colors, PillRole } from './PillButton.types';

/** Selected = the action green on its wash (option A); else ink on raised. */
export function pillLook(color: Colors, selected: boolean) {
  return selected
    ? { fg: color.lapis, border: color.lapisWash, fill: color.lapisWash }
    : { fg: color.ink, border: color.rule, fill: color.raised };
}

/** A tab is selected, a radio or a checkbox checked; a disabled one says so. */
export const a11yState = (role: PillRole, selected: boolean, disabled = false) => ({
  ...(role === 'tab' ? { selected } : { checked: selected }),
  ...(disabled ? { disabled } : {}),
});

/** The glyph's ink: the selected green, unless it keeps its status tone. */
export const glyphInk = (color: Colors, item: FilterPill<string>, selected: boolean) =>
  selected && !item.keepTone
    ? pillLook(color, selected).fg
    : toneColors(color, item.tone ?? 'neutral').fg;

/** « 12» after the word when the API gave a count. */
export const countText = (count: number | undefined) => (count === undefined ? '' : ` ${count}`);

/** A pill that sets a value keeps the 44pt touch height, a tab 36; a fitted strip's is tighter. */
export const box = (role: PillRole, tight: boolean, disabled = false) => ({
  opacity: disabled ? 0.5 : 1,
  minHeight: role === 'tab' ? 36 : 44,
  paddingHorizontal: tight ? 8 : 14,
});

/** The unread badge while there is one. */
export const shownBadge = (badge: FilterPill<string>['badge']) =>
  badge && badge.count > 0 ? badge : null;
