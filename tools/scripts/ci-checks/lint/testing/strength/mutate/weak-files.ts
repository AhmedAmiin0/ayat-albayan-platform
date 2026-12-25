import { z } from 'zod';
import type { FileScore } from '../strength.types.ts';

const LIMIT = 80;
const NOTICED = ['Killed', 'Timeout'];
const MISSED = ['Survived', 'NoCoverage'];

const reportSchema = z.object({
  files: z.record(z.string(), z.object({ mutants: z.array(z.object({ status: z.string() })) })),
});

/** Reads Stryker's JSON report: the files whose tests notice too few mistakes, weakest first. */
export function weakFiles(json: unknown): FileScore[] {
  return Object.entries(reportSchema.parse(json).files)
    .map(([file, { mutants }]) => {
      const count = (kinds: readonly string[]): number =>
        mutants.filter(({ status }) => kinds.includes(status)).length;
      const noticed = count(NOTICED);
      return { file, score: (noticed / (noticed + count(MISSED))) * 100 };
    })
    .filter(({ score }) => score < LIMIT)
    .toSorted((a, b) => a.score - b.score);
}

export function weakReport(files: readonly FileScore[]): string[] {
  if (files.length === 0) return [`No file below ${LIMIT} %.`];
  return [
    `| File below ${LIMIT} % | Mistakes noticed % |`,
    '|---|---|',
    ...files.map(({ file, score }) => `| ${file} | ${Math.round(score * 10) / 10} |`),
  ];
}
