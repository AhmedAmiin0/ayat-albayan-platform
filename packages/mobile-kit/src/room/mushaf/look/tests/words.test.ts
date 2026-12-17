import { t } from '../../../../lib/i18n/i18n';
import { mushafNumber, wordLabel } from '../mushaf-words';

const PLAIN = { mark: null, shaded: false, pointer: null } as const;

describe('what a word of the shared page says to a screen reader', () => {
  it('writes verse numbers in Arabic-Indic digits in the Arabic UI', () => {
    expect(mushafNumber(255)).toBe('٢٥٥');
  });

  it('names the word and its verse, then its mark, its shade and who points at it', () => {
    const at = { word: '2:255:3' as const, text: 'هُوَ' };
    expect(wordLabel(PLAIN, at)).toBe(
      t.mushaf.word.replace('{word}', 'هُوَ').replace('{ayah}', '٢٥٥'),
    );
    const full = wordLabel({ mark: 'tajweed', shaded: true, pointer: 'me' }, at);
    expect(full.split('، ').slice(-3)).toEqual([
      t.mushaf.kinds.tajweed,
      t.mushaf.shaded,
      t.mushaf.pointer.me,
    ]);
  });
});
