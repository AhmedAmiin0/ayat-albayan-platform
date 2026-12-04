import { lineStyle, pressStyle } from '@/sales/sales/components/SalesLessonRow/row-style';

test('a pressed row adds the sunk surface, a resting row keeps only its line', () => {
  const style = pressStyle('sunk');
  expect(style({ pressed: true })).toEqual([lineStyle, { backgroundColor: 'sunk' }]);
  expect(style({ pressed: false })).toEqual([lineStyle, null]);
});
