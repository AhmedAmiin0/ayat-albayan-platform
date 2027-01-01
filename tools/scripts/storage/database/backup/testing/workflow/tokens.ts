import type { Token } from './expression.types.ts';

const TOKEN = /\s*(?:'((?:[^']|'')*)'|(\|\||&&|==|!=|[!(),])|([A-Za-z][\w.-]*))\s*/y;

/** The words and signs of an expression; anything else in it throws. */
export function tokensOf(source: string): Token[] {
  const tokens: Token[] = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < source.length) {
    const rest = source.slice(TOKEN.lastIndex);
    const [, text, sign, word] = TOKEN.exec(source) ?? [];
    const found: Token[] = [
      { kind: 'text', text },
      { kind: 'sign', text: sign },
      { kind: 'word', text: word },
    ].filter((token): token is Token => token.text !== undefined);
    if (found.length === 0) throw new Error(`not understood: «${rest}»`);
    tokens.push(...found);
  }
  return tokens;
}
