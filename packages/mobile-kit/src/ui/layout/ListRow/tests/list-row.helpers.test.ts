import type { PressableStateCallbackType } from 'react-native';
import { listRowPressStyle, listRowStyle } from '../list-row.helpers';

const color = { rule: 'rule', raised: 'raised', sunk: 'sunk' };
const state = (pressed: boolean): PressableStateCallbackType => ({ pressed });

test('alone the row draws its own fill and hairline; in an inset group it draws neither', () => {
  expect(listRowStyle(color, false)).toMatchObject({
    borderBottomWidth: 1,
    borderBottomColor: 'rule',
    backgroundColor: 'raised',
  });
  const grouped = listRowStyle(color, true);
  expect(grouped.borderBottomWidth).toBeUndefined();
  expect(grouped.backgroundColor).toBeUndefined();
  expect(grouped.minHeight).toBe(56);
});

test('a pressed row sinks and dims; at rest it keeps the row style only', () => {
  const row = listRowStyle(color, true);
  const press = listRowPressStyle(row, color);
  expect(press(state(true))).toEqual([row, { backgroundColor: 'sunk', opacity: 0.85 }]);
  expect(press(state(false))).toEqual([row, null]);
});
