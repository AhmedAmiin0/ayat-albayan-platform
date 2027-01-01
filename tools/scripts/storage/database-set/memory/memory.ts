import { partsSchema } from './memory.schemas.ts';
import type { PartMemory, SetLimits } from './memory.types.ts';

const SAMPLE = /^(\S+) ([\d.]+)([A-Za-z]+) \/ /;
const IN_MB: Readonly<Record<string, number>> = {
  B: 1 / 1_048_576,
  KiB: 1 / 1024,
  MiB: 1,
  GiB: 1024,
};
const NEAR = 0.9;
const GOOD_STATE = 'running false 0';

export function limitsOf(compose: unknown): SetLimits {
  const { name, services } = partsSchema.parse(compose);
  return Object.fromEntries(
    Object.entries(services).map(([part, { mem_limit: limit, container_name: own }]) => [
      own ?? `${name}-${part}-1`,
      { part, limit },
    ]),
  );
}

function inMegabytes(amount: string, unit: string): number {
  const factor = IN_MB[unit];
  if (factor === undefined) throw new Error(`docker measures in a unit that is new here: ${unit}`);
  return Number(amount) * factor;
}

/** `samples`: lines of `docker stats`, `<name> <used> / <limit>`. A part without one has peak 0. */
export function peaks(samples: string, limits: SetLimits): PartMemory[] {
  const read = samples.split('\n').flatMap((line) => {
    const [, name = '', amount = '', unit = ''] = SAMPLE.exec(line) ?? [];
    return name ? [{ name, used: inMegabytes(amount, unit) }] : [];
  });
  return Object.entries(limits).map(([container, { part, limit }]) => {
    const own = read.filter(({ name }) => name === container).map(({ used }) => used);
    return { part, peak: Math.ceil(Math.max(0, ...own)), limit };
  });
}

const STATE = /^\/?(\S+) (.+)$/;

/**
 * What makes the night red. `states`: lines of `docker inspect`, `<name> <status> <killed for
 * memory> <starts again>`; with `limits` a part that has no line is told, too.
 */
export function troubles(
  parts: readonly PartMemory[],
  states: string,
  limits: SetLimits = {},
): string[] {
  const seen = states.split('\n').flatMap((line) => {
    const [, name = '', state = ''] = STATE.exec(line) ?? [];
    return name ? [{ name, state }] : [];
  });
  return [
    ...parts.filter(({ peak }) => peak === 0).map(({ part }) => `${part} was never measured`),
    ...parts
      .filter(({ peak, limit }) => peak > limit * NEAR)
      .map(({ part, peak, limit }) => `${part} took ${peak} of ${limit} MB: over 90 %`),
    ...seen
      .filter(({ state }) => state !== GOOD_STATE)
      .map(({ name, state }) => `${name} is not as it was started: ${state}`),
    ...Object.keys(limits)
      .filter((name) => !seen.some((one) => one.name === name))
      .map((name) => `${name} is gone`),
  ];
}

const share = (peak: number, limit: number): string => `${Math.round((peak / limit) * 100)} %`;
const sum = (numbers: readonly number[]): number => numbers.reduce((all, one) => all + one, 0);

export function memoryTable(parts: readonly PartMemory[]): string {
  const peak = sum(parts.map((one) => one.peak));
  const limit = sum(parts.map((one) => one.limit));
  return [
    '| Part | Peak MB | Limit MB | Of the limit |',
    '|---|---:|---:|---:|',
    ...parts.map(
      (one) => `| ${one.part} | ${one.peak} | ${one.limit} | ${share(one.peak, one.limit)} |`,
    ),
    `| **all** | **${peak}** | **${limit}** | **${share(peak, limit)}** |`,
    '',
  ].join('\n');
}
