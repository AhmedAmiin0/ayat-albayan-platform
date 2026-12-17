import { palette } from '../../../../theme';
import { iconButtonFill, iconButtonRadius } from '../icon-button.helpers';

const light = palette.light;

test('filled: the lapis fill, darker while held', () => {
  expect(iconButtonFill('filled', light, false)).toBe(light.lapisFill);
  expect(iconButtonFill('filled', light, true)).toBe(light.lapisHover);
});

test('ghost: clear, a lapis wash while held', () => {
  expect(iconButtonFill('ghost', light, false)).toBe('transparent');
  expect(iconButtonFill('ghost', light, true)).toBe(light.lapisWash);
});

test('filled is a circle, ghost a rounded square', () => {
  expect(iconButtonRadius('filled')).toBe(999);
  expect(iconButtonRadius('ghost')).toBe(8);
});
