import { Ltr } from '@ab/web-kit';
import type { LeadRowNameProps } from './LeadRowName.types';

/** Time ends the first line and the source starts the second, so neither moves with the name. */
export function LeadRowName({ name, row }: LeadRowNameProps) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <div className="flex min-w-0 items-baseline gap-2.5">
        <span className="min-w-0 truncate font-semibold">{name ?? <Ltr>{row.phone}</Ltr>}</span>
        <time
          dateTime={row.time.at}
          title={row.time.title}
          className="ms-auto shrink-0 whitespace-nowrap text-2xs text-ink-3 tabular-nums"
        >
          {row.time.text}
        </time>
      </div>
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 text-2xs text-ink-3">
        <span>{row.source}</span>
        {name && <Ltr>{row.phone}</Ltr>}
      </div>
    </div>
  );
}
