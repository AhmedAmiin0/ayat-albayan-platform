import type { Palette } from '../../../../../../../theme';
import type { ChipInk, ChipView } from '../../../WeekdayTimePicker.types';

/**
 * Picked: the action green on its wash; a time sales may not take: sunk and quiet. Gold never
 * edges a control (docs/07 §1), so a busy time differs only by its ▲ line.
 */
export function chipInk(color: Palette, chip: ChipView): ChipInk {
  if (chip.checked) {
    return { fill: color.lapisWash, edge: color.lapis, ink: color.lapis, sub: color.lapis };
  }
  if (chip.disabled) return { fill: color.sunk, edge: color.rule, ink: color.ink3, sub: color.bad };
  return { fill: color.raised, edge: color.rule, ink: color.ink, sub: color.act };
}
