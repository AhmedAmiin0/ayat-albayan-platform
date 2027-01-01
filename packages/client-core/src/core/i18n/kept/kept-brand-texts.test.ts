import { flattenStrings } from '@ab/i18n';
import { describe, expect, it } from 'vitest';
import ar from '@ab/shared/i18n/ar.json' with { type: 'json' };
import en from '@ab/shared/i18n/en.json' with { type: 'json' };

/** The academy's name in both languages, and its web addresses. */
const BRAND = /آيات البيان|ayat[- ]?al[- ]?bayan/i;

const naming = (tree: object): Record<string, string> =>
  Object.fromEntries(Object.entries(flattenStrings(tree)).filter(([, text]) => BRAND.test(text)));

// These texts get slots for the academy's name; filled in, they must read as they do here.
describe('the texts that name the academy (R-GND-01)', () => {
  it('keep their keys and words in both languages', async () => {
    const kept = { ar: naming(ar), en: naming(en) };
    await expect(`${JSON.stringify(kept, null, 1)}\n`).toMatchFileSnapshot(
      './__snapshots__/brand-texts.json',
    );
  });
});
