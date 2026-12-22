import type { ImportCountsProps } from './ImportCounts.types';
import { countLines } from './import-counts.helpers';

/** The preview and the run share one code path, so both show the same counts. */
export function ImportCounts({ title, summary, existingLabel }: ImportCountsProps) {
  return (
    <section aria-label={title} className="grid gap-2 rounded-md border border-rule bg-sunk p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {countLines(summary, existingLabel).map((line) => (
          <div key={line.key} className="flex justify-between gap-3">
            <dt className="text-ink-2">{line.label}</dt>
            <dd className="font-semibold tabular-nums">{line.count}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
