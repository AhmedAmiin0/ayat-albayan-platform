import { palette } from '../../../../../../../theme';
import type { ChipView } from '../../../WeekdayTimePicker.types';
import { chipInk } from './time-chip.helpers';

const color = palette.light;
const chip = (over: Partial<ChipView>): ChipView => ({
  time: '17:00',
  label: '17:00',
  sub: null,
  name: '17:00',
  hint: undefined,
  checked: false,
  busy: false,
  disabled: false,
  ...over,
});

test('docs/07 §1: a busy time keeps the neutral edge; its ▲ line, not gold, says it is busy', () => {
  const busy = chipInk(color, chip({ busy: true, sub: '▲ x' }));
  expect(busy.edge).toBe(color.rule);
  expect(busy.sub).toBe(color.act);
  expect(chipInk(color, chip({})).edge).toBe(color.rule);
});

test('picked: the action green on its wash; refused: sunk, its reason in red', () => {
  expect(chipInk(color, chip({ checked: true }))).toEqual({
    fill: color.lapisWash,
    edge: color.lapis,
    ink: color.lapis,
    sub: color.lapis,
  });
  expect(chipInk(color, chip({ busy: true, disabled: true }))).toMatchObject({
    fill: color.sunk,
    ink: color.ink3,
    sub: color.bad,
  });
});
