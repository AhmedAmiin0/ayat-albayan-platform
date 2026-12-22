import { t } from '../../../../../../lib/i18n/i18n';
import { kindsOn, markedRuns, typedWordLabel, wordKey } from './typed-word.helpers';

const at = { n: 12, h: 1, w: 0 } as const;

describe('a typed word’s runs and label (docs/74 Phase 2)', () => {
  it('cuts the word around each marked letter, with its letter index', () => {
    const runs = markedRuns('يَقُولُ', [
      { l: 3, k: 'tajweed' },
      { l: 1, k: 'mistake' },
    ]);
    expect(runs).toEqual([
      { text: 'يَ', k: null, l: null },
      { text: 'قُ', k: 'mistake', l: 1 },
      { text: 'و', k: null, l: null },
      { text: 'لُ', k: 'tajweed', l: 3 },
    ]);
  });

  it('names the word, its verse and half, then its kinds once each', () => {
    const marks = { kinds: ['mistake' as const], letters: [{ l: 0, k: 'mistake' as const }] };
    expect(kindsOn(marks)).toEqual(['mistake']);
    expect(typedWordLabel(at, 'كَلِمَة', [])).toContain(t.bookReport.halves.ajuz);
    expect(typedWordLabel(at, 'كَلِمَة', kindsOn(marks))).toContain(t.mushaf.kinds.mistake);
    expect(wordKey(at)).toBe('12-1-0');
  });
});
