import type { RanSpec, RanSuite } from './ran.schemas.ts';
import { reportSchema } from './ran.schemas.ts';
import type { AskedSpecs } from './ran.types.ts';

const RAN = new Set(['expected', 'flaky']);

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
  const notClean = own.flatMap((name) =>
    endsOf(name)
      .filter(({ status }) => status !== 'expected')
      .map(({ title, status }) => `${name}: «${title}» is ${status}`),
  );
  return [...silent, ...notClean];
}
