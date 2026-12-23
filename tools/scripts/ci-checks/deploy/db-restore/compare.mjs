// Two database snapshots (snapshot.mjs): { section: [line, …] }, compared as sets of lines.
const SHOWN = 12;

const without = (lines, others) => {
  const known = new Set(others);
  return lines.filter((line) => !known.has(line)).sort();
};

/** One entry per section that differs: what only the source has, and what only the target has. */
export function differences(source, target) {
  return Object.keys(source)
    .map((section) => ({
      section,
      missing: without(source[section], target[section] ?? []),
      extra: without(target[section] ?? [], source[section]),
    }))
    .filter(({ missing, extra }) => missing.length + extra.length > 0);
}

/** Sections with nothing in the source: comparing them would prove nothing. */
export const emptySections = (source) =>
  Object.keys(source).filter((section) => source[section].length === 0);

const sample = (mark, lines) => [
  ...lines.slice(0, SHOWN).map((line) => `  ${mark} ${line}`),
  ...(lines.length > SHOWN ? [`  ${mark} … ${lines.length - SHOWN} more`] : []),
];

export const report = (found) =>
  found
    .flatMap(({ section, missing, extra }) => [
      `${section}: ${missing.length} only in the source, ${extra.length} only in the restored database`,
      ...sample('<', missing),
      ...sample('>', extra),
    ])
    .join('\n');
