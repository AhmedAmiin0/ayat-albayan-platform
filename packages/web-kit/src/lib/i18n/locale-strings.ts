import type { Locale } from '@ab/core';
import { z } from 'zod';

// The English copy (en.json, ≈ 265 KB) is NOT in the main bundle: Arabic is the default, so the
// English texts are their own chunk, fetched only when the chosen language is English
// (docs/27 Wave E, e-lazy-1). main.tsx writes them into `t` before boot.tsx loads any screen,
// so a string copied at module load is already English.

/** The English bundle, as its own chunk. */
type LoadBundle = () => Promise<object>;

const importEnglish: LoadBundle = async () => (await import('@ab/shared/i18n/en.json')).default;

/** A branch of a bundle tree, kept by reference so it is written in place. */
const branch = z.custom<object>((value) => value instanceof Object);

const childOf = (node: object, key: string): unknown =>
  Object.hasOwn(node, key) ? Reflect.get(node, key) : undefined;

/**
 * Writes `source`'s string leaves over `target`'s IN PLACE (walking the trees, so a key that holds
 * a dot — 'permissions.items' has 'leads.read' — is written like any other); how many it wrote.
 */
function writeTree(target: object, source: object): number {
  const entries: [string, unknown][] = Object.entries(source);
  return entries.reduce((n, [key, value]) => n + writeEntry(target, key, value), 0);
}

/** A non-empty text replaces only a text. */
function writeText(target: object, key: string, value: string): number {
  if (typeof childOf(target, key) !== 'string' || value === '') return 0;
  Reflect.set(target, key, value);
  return 1;
}

/** One key of `source`: a text over a text, or a branch walked into a branch. */
function writeEntry(target: object, key: string, value: unknown): number {
  if (typeof value === 'string') return writeText(target, key, value);
  const current = branch.safeParse(childOf(target, key));
  const next = branch.safeParse(value);
  if (!current.success || !next.success) return 0;
  return writeTree(current.data, next.data);
}

/**
 * Writes the chosen language's texts into `target` (lib/i18n `t`) IN PLACE and returns the language
 * now shown. Arabic is bundled, so it loads nothing. A failed chunk leaves the Arabic texts, which
 * are always complete, and returns 'ar' so the page direction and the overrides follow them too.
 */
export async function loadLocaleStrings(
  target: object,
  locale: Locale,
  load: LoadBundle = importEnglish,
): Promise<Locale> {
  if (locale !== 'en') return locale;
  try {
    writeTree(target, await load());
    return 'en';
  } catch {
    return 'ar';
  }
}
