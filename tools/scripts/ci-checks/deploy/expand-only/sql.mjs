// A migration read as statements. Comments, string literals and dollar-quoted bodies are blanked
// with their newlines kept, so offsets and line numbers stay the file's own; quoted names stay. One
// alternation scanned left to right lets whichever lexeme opens first own its text, so a `--` in a
// string or a `'` in a comment cannot cut the other short. Postgres nests block comments and this
// does not: the tail of a nested one is read as SQL, which can add a finding but never hide one.
const LEXEMES = new RegExp(
  [
    String.raw`--[^\n]*`,
    String.raw`/\*[\s\S]*?\*/`,
    String.raw`(?<![\w$])[eE]'(?:[^'\\]|\\[\s\S]|'')*'`,
    String.raw`'(?:[^']|'')*'`,
    String.raw`"(?:[^"]|"")*"`,
    String.raw`(?<![\w$])\$([A-Za-z_]\w*)?\$[\s\S]*?\$\1\$`,
  ].join('|'),
  'g',
);
const SHOWN = 90;
const DEPTH = { '(': 1, ')': -1 };

const blank = (lexeme) => lexeme.replace(/[^\n]/g, ' ');
const masked = (sql) =>
  sql.replace(LEXEMES, (lexeme) => (lexeme.startsWith('"') ? lexeme : blank(lexeme)));
const words = (text) => text.toLowerCase().replaceAll('"', '').replace(/\s+/g, ' ').trim();
const flat = (text) => text.replace(/\s+/g, ' ').trim();
const shown = (text) => {
  const line = flat(text);
  return line.length > SHOWN ? `${line.slice(0, SHOWN)}…` : line;
};
const lineAt = (sql, at) => sql.slice(0, at).split('\n').length;

/** Each statement: the line it starts on, its lower-case words to match, its own text to show. */
export function statements(sql) {
  return [...masked(sql).matchAll(/[^;]+/g)]
    .filter((m) => m[0].trim() !== '')
    .map((m) => ({ at: m.index + m[0].search(/\S/), end: m.index + m[0].length, body: m[0] }))
    .map(({ at, end, body }) => ({
      line: lineAt(sql, at),
      words: words(body),
      text: shown(sql.slice(at, end)),
    }));
}

/** The parts of a comma list, leaving the commas inside parentheses alone. */
export function splitTop(text) {
  let depth = 0;
  const cuts = text.split('').flatMap((ch, i) => {
    depth += DEPTH[ch] ?? 0;
    return ch === ',' && depth === 0 ? [i] : [];
  });
  return [-1, ...cuts].map((cut, k) => text.slice(cut + 1, cuts[k] ?? text.length).trim());
}

/** The text inside the parentheses that open at index `open`. */
export function parenGroup(text, open) {
  let depth = 0;
  const close = text
    .slice(open)
    .split('')
    .findIndex((ch) => {
      depth += DEPTH[ch] ?? 0;
      return depth === 0;
    });
  return text.slice(open + 1, open + close);
}
