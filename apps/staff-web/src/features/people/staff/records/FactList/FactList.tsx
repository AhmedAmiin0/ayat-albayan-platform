import { Ltr } from '@ab/web-kit';
import type { FactListProps } from './FactList.types';

/** What is known of one thing, a line each: the name of it, then what it is. */
export function FactList({ facts }: FactListProps) {
  return (
    <dl className="text-sm">
      {facts.map(({ label, value, ltr }) => (
        <div
          key={label}
          className="grid grid-cols-3 gap-x-4 border-b border-rule py-3 last:border-0"
        >
          <dt className="text-ink-2">{label}</dt>
          <dd className="col-span-2 min-w-0 font-medium wrap-anywhere tabular-nums">
            {ltr === true ? <Ltr className="whitespace-normal">{value}</Ltr> : value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
