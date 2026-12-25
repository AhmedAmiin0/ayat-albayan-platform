const wordsOf = (text: string): string[] => text.split(/\s+/).filter(Boolean);

/**
 * What the full name says besides the short one: «معهد النور» without «النور» → «معهد». Empty when
 * nothing is left or the short name is not in the full one, so the line above the name is left out.
 */
export function kindWord(name: string, short: string): string {
  const words = wordsOf(name);
  const brand = wordsOf(short);
  const at = words.findIndex((_, i) => brand.every((word, j) => words[i + j] === word));
  const rest = [...words.slice(0, at), ...words.slice(at + brand.length)];
  return at < 0 || brand.length === 0 ? '' : rest.join(' ');
}
