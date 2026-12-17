import { palette } from '../../../../theme';
import { buttonLook } from '../button-look';

const light = palette.light;

test.each([
  ['primary', light.lapisFill, light.lapisHover],
  ['secondary', light.raised, light.sunk],
  ['danger', light.raised, light.badSoft],
  ['ghost', 'transparent', light.lapisWash],
] as const)('%s: its own fill at rest and while held', (variant, rest, held) => {
  expect(buttonLook(variant, light, false).bg).toBe(rest);
  expect(buttonLook(variant, light, true).bg).toBe(held);
});

test('ghost has no edge; the others a 1pt edge', () => {
  expect(buttonLook('ghost', light, false).edge).toBe(0);
  expect(buttonLook('primary', light, false).edge).toBe(1);
});
