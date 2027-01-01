const FROM = /^(?:import|export)\b[^;'"`]*?\bfrom\s*(['"])[^'"\n]+\1;?/gm;
const BARE = /^import\s*(['"])[^'"\n]+\1;?/gm;
const NO_CODE = /^\s*(?:$|\/\/|\/?\*)/;

const LATE = /\b(import|require|mock|\w+Actual|\w+Mock)\((['"])[^'"\n]+\2/g;

const statements = (text: string): RegExpExecArray[] => [
  ...text.matchAll(FROM),
  ...text.matchAll(BARE),
];

const lineAt = (text: string, index: number): number => text.slice(0, index).split('\n').length;

/** The numbers of the lines that hold code: no import or re-export, comment or blank line. */
export function codeLines(text: string): ReadonlySet<number> {
  const imports = new Set(
    statements(text).flatMap((found) => {
      const first = lineAt(text, found.index);
      return found[0].split('\n').map((_, i) => first + i);
    }),
  );
  const lines = text.split('\n').map((line, i) => ({ line, at: i + 1 }));
  return new Set(
    lines.filter(({ line, at }) => !NO_CODE.test(line) && !imports.has(at)).map(({ at }) => at),
  );
}

/** What a file imports, each as written (`x`, `x as y`, `* as z`), without the path. */
function bindings(text: string): string[] {
  return statements(text)
    .filter(([statement]) => statement.startsWith('import'))
    .flatMap(([statement]) =>
      statement
        .replace(/^import\s*/, '')
        .replace(/(?:\bfrom\s*)?(['"])[^'"\n]+\1;?$/, '')
        .split(/[{},]/),
    )
    .map((part) => part.trim().replace(/^type\s+/, ''))
    .filter((part) => part !== '');
}

const localName = (binding: string): string => binding.split(/\s+/).at(-1) ?? binding;

/** The names that `text` imports and `old` did not, or not as the same thing. */
export function newBindings(old: string, text: string): string[] {
  const before = new Set(bindings(old));
  return bindings(text)
    .filter((binding) => !before.has(binding))
    .map(localName);
}

function codeOf(text: string): Set<string> {
  const lines = text.split('\n');
  return new Set([...codeLines(text)].map((line) => lines[line - 1]?.trim() ?? ''));
}

/** Whether two files are one that moved: half of the lines of code of each are in the other. */
export function isSameCode(old: string, text: string): boolean {
  const [before, now] = [codeOf(old), codeOf(text)];
  const shared = [...before].filter((line) => now.has(line));
  return shared.length * 2 >= Math.max(before.size, now.size);
}

/** A line without the module path of a late import or a mock. */
export const withoutPaths = (line: string): string => line.replace(LATE, '$1(');
