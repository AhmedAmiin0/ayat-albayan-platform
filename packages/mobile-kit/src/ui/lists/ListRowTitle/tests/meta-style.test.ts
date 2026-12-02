import { palette, type } from '../../../../theme';
import { metaStyle } from '../meta-style';

const color = palette.light;

test('strong meta reads as data: xs, ink2, full opacity', () => {
  expect(metaStyle(true, color)).toEqual({
    fontFamily: type.ui[500],
    fontSize: type.size.xs,
    color: color.ink2,
    opacity: 1,
  });
});

test.each([false, undefined])('quiet meta (%s) steps back: 2xs, ink3, 0.85', (strong) => {
  expect(metaStyle(strong, color)).toEqual({
    fontFamily: type.ui[400],
    fontSize: type.size['2xs'],
    color: color.ink3,
    opacity: 0.85,
  });
});
