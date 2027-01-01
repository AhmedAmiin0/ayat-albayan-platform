import { palette } from '../../../../theme';
import { itemColors, itemScale } from '../calendar-look';

const color = palette.light;

describe('itemColors', () => {
  test('a confirmed lesson fills with its soft tone and keeps a solid start bar', () => {
    expect(itemColors(color, { tone: 'ok', glyph: 'fill' })).toEqual({
      fill: color.okSoft,
      bar: color.ok,
      border: 'solid',
      struck: false,
    });
  });

  test('a lesson still to confirm is a solid outline: its hollow glyph, not only its tone', () => {
    expect(itemColors(color, { tone: 'act', glyph: 'hollow' })).toEqual({
      fill: 'transparent',
      bar: color.act,
      border: 'solid',
      struck: false,
    });
  });

  test('a cancelled lesson is an outline with struck words, never colour alone', () => {
    expect(itemColors(color, { tone: 'bad', glyph: 'struck' })).toEqual({
      fill: 'transparent',
      bar: color.bad,
      border: 'dashed',
      struck: true,
    });
  });
});

describe('itemScale', () => {
  test('keeps the text between the normal size and the largest the grid holds', () => {
    expect(itemScale(0.85)).toBe(1);
    expect(itemScale(1.3)).toBe(1.3);
    expect(itemScale(3)).toBe(1.6);
  });
});
