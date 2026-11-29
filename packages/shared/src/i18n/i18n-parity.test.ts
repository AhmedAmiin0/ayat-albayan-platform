import { describe, expect, it } from 'vitest';
import ar from '../../i18n/ar.json' with { type: 'json' };
import en from '../../i18n/en.json' with { type: 'json' };

// en.json mirrors ar.json (Phase 7): the same key tree, and every string keeps the same
// {placeholders}, so `t` can swap dictionaries without any call site changing.
type Leaf = [path: string, value: unknown];

function leaves(node: unknown, path: string): Leaf[] {
  if (node && typeof node === 'object') {
    return Object.entries(node).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
  }
  return [[path, node]];
}

const isFilled = (v: unknown): boolean => typeof v === 'string' && v.trim() !== '';

const tokens = (v: unknown): string[] =>
  typeof v === 'string' ? (v.match(/\{[A-Za-z0-9_]+\}/g) ?? []).sort() : [];

describe('en.json ↔ ar.json', () => {
  const arLeaves = new Map(leaves(ar, ''));
  const enLeaves = new Map(leaves(en, ''));

  it('has exactly the same keys', () => {
    expect([...enLeaves.keys()].filter((k) => !arLeaves.has(k))).toEqual([]);
    expect([...arLeaves.keys()].filter((k) => !enLeaves.has(k))).toEqual([]);
  });

  it('every English value is a non-empty string where Arabic has a string', () => {
    const bad = [...arLeaves].filter(
      ([k, v]) => typeof v === 'string' && !isFilled(enLeaves.get(k)),
    );
    expect(bad.map(([k]) => k)).toEqual([]);
  });

  it('keeps the same {placeholders} in every string', () => {
    const diff = [...arLeaves].filter(
      ([k, v]) => tokens(v).join() !== tokens(enLeaves.get(k)).join(),
    );
    expect(diff.map(([k]) => k)).toEqual([]);
  });
});

/** Names that stay Arabic in every language: the language name and the academy name (docs/50). */
const ENDONYMS = new Set(['language.ar', 'familyApp.signIn.wordmarkArabic']);

describe('en.json is fully English', () => {
  it('has no Arabic letters except the Arabic endonyms', () => {
    const arabic = leaves(en, '').filter(([k, v]) => !ENDONYMS.has(k) && /[؀-ۿ]/.test(String(v)));
    expect(arabic.map(([k]) => k)).toEqual([]);
  });
});
