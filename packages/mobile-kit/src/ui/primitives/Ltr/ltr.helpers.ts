/**
 * Wraps a left-to-right value in Unicode isolates (LRI … PDI). Android ignores `writingDirection`,
 * and a phone has no strong letters, so without them an RTL line prints «7730 214 55 966+».
 * Tests find isolated text with `getByText(ltr('AB-0183'))`.
 */
export function ltr(value: string): string {
  return `⁦${value}⁩`;
}

/**
 * Free text (a name, a note) spliced into a UI-language sentence, in a first-strong isolate
 * (FSI … PDI): it keeps its own direction and never reorders the sentence around it.
 */
export const isolate = (s: string): string => `⁨${s}⁩`;
