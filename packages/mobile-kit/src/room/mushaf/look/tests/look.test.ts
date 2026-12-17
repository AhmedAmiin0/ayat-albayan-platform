import { palette } from '../../../../theme';
import { toolSwatch, wordStyle } from '../mushaf-look';

const color = palette.light;
const PLAIN = { mark: null, shaded: false, pointer: null } as const;

describe('how a word of the shared page looks', () => {
  it('a plain word has no tint and no line', () => {
    expect(wordStyle(PLAIN, color)).toEqual({});
  });

  it('each mark kind has its own line style as well as its tint', () => {
    const lines = (['mistake', 'tajweed', 'note'] as const).map((mark) => {
      const style = wordStyle({ ...PLAIN, mark }, color);
      return [style.textDecorationStyle, style.backgroundColor];
    });
    expect(lines).toEqual([
      ['solid', color.badSoft],
      ['dashed', color.actSoft],
      ['dotted', color.neutralSoft],
    ]);
  });

  it('a shaded ayah tints its words, a mark tints over the shade', () => {
    expect(wordStyle({ ...PLAIN, shaded: true }, color).backgroundColor).toBe(color.okSoft);
    const both = wordStyle({ ...PLAIN, shaded: true, mark: 'mistake' }, color);
    expect(both.backgroundColor).toBe(color.badSoft);
  });

  it('a pointed word is drawn in the pointer colour', () => {
    expect(wordStyle({ ...PLAIN, pointer: 'teacher' }, color).color).toBe(color.lapis);
  });

  it('every tool has a swatch, the eraser a plain one', () => {
    expect(toolSwatch('shade', color).backgroundColor).toBe(color.okSoft);
    expect(toolSwatch('erase', color).backgroundColor).toBe(color.page);
    expect(toolSwatch('point', color).backgroundColor).toBe(color.lapisWash);
  });
});
