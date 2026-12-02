// What guard:shared-types fails on (docs/62 part 3 §4 «Guard»): an app declaration that another
// workspace imports, or one whose shape a package or another app also declares. Component props
// keep their shape check off, since §4 keeps them with their component.
import { isProps } from '../home.mjs';

const CHECKED = {
  'imported-across': () => true,
  'same-shape': (row) => !isProps(row),
};

const peersOf = (report, row) =>
  (report.byShape.find((g) => g.declarations.includes(row.id))?.declarations ?? []).filter(
    (id) => id !== row.id,
  );

const DETAIL = {
  'imported-across': (row) => `imported by ${row.importers.join(', ')}`,
  'same-shape': (row, report) => `same shape as ${peersOf(report, row).join(', ')}`,
};

/** One `{ id, mark, home, detail }` per failing mark, in the report's order. */
export function guardFailures(report) {
  return report.declarations.flatMap((row) =>
    row.marks
      .filter((mark) => CHECKED[mark](row))
      .map((mark) => ({
        id: row.id,
        mark,
        home: row.home ?? row.decision ?? '',
        detail: DETAIL[mark](row, report),
      })),
  );
}

/** One indented line per failure. */
export const failureLines = (failures) =>
  failures.map((f) => `  ${f.id}: ${f.mark}; ${f.detail}; home: ${f.home}`);
