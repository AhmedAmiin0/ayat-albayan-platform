import type { Palette } from '../../../../../../../theme';
import type { ChipInk, ChipView } from '../../../WeekdayTimePicker.types';

/** Picked: the action green on its wash; a time sales may not take: sunk and quiet. */
export function chipInk(color: Palette, chip: ChipView): ChipInk {
  if (chip.checked) {
    return { fill: color.lapisWash, edge: color.lapis, ink: color.lapis, sub: color.lapis };
  }
  if (chip.disabled) return { fill: color.sunk, edge: color.rule, ink: color.ink3, sub: color.bad };
  const edge = chip.busy ? color.goldSoft : color.rule;
  return { fill: color.raised, edge, ink: color.ink, sub: color.act };
}
