import type { RanSpec, RanSuite } from './ran.schemas.ts';
import { reportSchema } from './ran.schemas.ts';
import type { AskedSpecs } from './ran.types.ts';

const RAN = new Set(['expected', 'flaky']);
const NOT_RUN = new Set(['skipped']);
const NOT_CLEAN = new Set(['skipped', 'flaky', 'unexpected']);

const specsOf = ({ specs, suites = [] }: RanSuite): readonly RanSpec[] => [
  ...specs,
  ...suites.flatMap(specsOf),
];

/** What was asked and did not run, a line each: Playwright is green when a test is skipped. */
export function missing(report: unknown, { journeys, own }: AskedSpecs): string[] {
  const all = reportSchema.parse(report).suites.flatMap(specsOf);
  const endsOf = (name: string) =>
    all
      .filter(({ file }) => file === name || file.endsWith(`/${name}`))
      .flatMap(({ title, tests }) => tests.map(({ status }) => ({ title, status })));
  const silent = [...journeys, ...own]
    .filter((name) => !endsOf(name).some(({ status }) => RAN.has(status)))
    .map((name) => `${name}: no test ran`);
  const told = (names: readonly string[], ends: ReadonlySet<string>) =>
    names.flatMap((name) =>
      endsOf(name)
        .filter(({ status }) => ends.has(status))
        .map(({ title, status }) => `${name}: «${title}» is ${status}`),
    );
  return [...silent, ...told(journeys, NOT_RUN), ...told(own, NOT_CLEAN)];
}
