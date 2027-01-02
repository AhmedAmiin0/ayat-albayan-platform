import { describe, expect, it } from 'vitest';
import { READY_SCHEMES, readyScheme, schemeBody } from '..';

const costs = (key: Parameters<typeof readyScheme>[0]) =>
  Object.fromEntries(readyScheme(key).body.kinds.map((kind) => [kind.key, kind.cost / 4]));

describe('the ready schemes', () => {
  it('are one of the base and four that need the quran part', () => {
    expect(READY_SCHEMES.map((scheme) => [scheme.key, scheme.needs])).toEqual([
      ['basic', null],
      ['quran_basic', 'quran'],
      ['quran_tajweed', 'quran'],
      ['quran_four_places', 'quran'],
      ['quran_young', 'quran'],
    ]);
  });

  it.each(READY_SCHEMES.map((scheme) => [scheme.key, scheme] as const))(
    '%s is a valid scheme out of 100 that says nothing of failing',
    (_, scheme) => {
      expect(schemeBody.parse(scheme.body)).toEqual(scheme.body);
      expect(scheme.body.parts.reduce((sum, part) => sum + part.out_of, 0)).toBe(400);
      expect(scheme.body.fail_word_shown).toBe(false);
    },
  );

  it('are named in both languages, each its own way', () => {
    const { names } = readyScheme('basic');
    expect(names).toEqual({ ar: 'الأساسي', en: 'Basic' });
    for (const lang of ['ar', 'en'] as const) {
      const all = READY_SCHEMES.map((scheme) => scheme.names[lang]);
      expect(all.every((name) => name.length > 3)).toBe(true);
      expect(new Set(all).size).toBe(all.length);
    }
  });

  it('take off what the plan names', () => {
    expect(costs('basic')).toEqual({ mistake: 2, helped: 1 });
    expect(costs('quran_basic')).toEqual({ prompted: 2, alerted: 1, tajweed: 0.5 });
    expect(costs('quran_tajweed')).toEqual({ prompted: 2, alerted: 1, tajweed: 1 });
    expect(costs('quran_four_places')).toEqual({ prompted: 2, alerted: 1 });
    expect(costs('quran_young')).toEqual({ prompted: 1, alerted: 0 });
  });

  it('ask 80 to pass, and nothing of the young', () => {
    expect(READY_SCHEMES.map((scheme) => scheme.body.pass_pct)).toEqual([80, 80, 80, 80, null]);
  });

  it('never name a word of recitation in the one of the base', () => {
    expect(JSON.stringify(readyScheme('basic'))).not.toMatch(/تلقين|تنبيه|تجويد|quran/);
  });
});
