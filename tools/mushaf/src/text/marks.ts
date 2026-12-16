const MARK_ONLY = /^[\u06D6-\u06ED]+$/u;

/** A token made only of pause, sajda or section marks (U+06D6–U+06ED, U+06DE and U+06E9 among them). */
export const isMarkOnly = (token: string): boolean => MARK_ONLY.test(token);

const isWord = (token: string): boolean => !isMarkOnly(token);

const appendTo = (words: string[], token: string): string[] =>
  isMarkOnly(token) && words.length > 0
    ? [...words.slice(0, -1), `${words.at(-1) ?? ''} ${token}`]
    : [...words, token];

/**
 * A mark joins the word before it (or the first word, when it opens the ayah), so a text with
 * pause marks numbers its words like one without them.
 */
export function attachMarks(tokens: readonly string[]): string[] {
  const first = tokens.findIndex(isWord);
  if (first <= 0) return tokens.reduce(appendTo, []);
  return tokens.slice(first + 1).reduce(appendTo, [tokens.slice(0, first + 1).join(' ')]);
}
