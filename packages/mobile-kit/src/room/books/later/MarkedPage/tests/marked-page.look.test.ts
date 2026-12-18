import { palette } from '../../../../../theme';
import { bandFill, ringLook } from '../marked-page.look';

const light = palette.light;

test('the kind shows in the stroke style: mistake solid, tajweed dashed, note dotted', () => {
  expect(ringLook('mistake', 1000)).toEqual({
    r: 25,
    stroke: light.bad,
    strokeWidth: 5,
    strokeDasharray: undefined,
  });
  expect(ringLook('tajweed', 1000)).toMatchObject({ stroke: light.act, strokeDasharray: [15, 10] });
  expect(ringLook('note', 1000)).toMatchObject({ stroke: light.read, strokeDasharray: [2.5, 7.5] });
});

test('the stroke and radius follow the page width', () => {
  expect(ringLook('mistake', 2000)).toMatchObject({ r: 50, strokeWidth: 10 });
});

test('bands take the highlighter palette keys, the same in both schemes', () => {
  expect(bandFill('yellow')).toBe(light.markYellow);
  expect(bandFill('green')).toBe(light.markGreen);
  expect(bandFill('pink')).toBe(palette.dark.markPink);
});
