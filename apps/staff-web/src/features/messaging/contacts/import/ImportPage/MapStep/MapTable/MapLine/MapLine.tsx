import { cn, Select } from '@ab/web-kit';
import type { MapLineProps } from './MapLine.types';

/** One column of the file; below 640px its sample and status sit under the cells they explain. */
export function MapLine({ row, targets }: MapLineProps) {
  const TD = 'border-t border-rule px-3 py-2 align-middle';
  const WIDE = 'max-sm:hidden';
  const NARROW = 'block text-xs text-ink-2 sm:hidden';
  return (
    <tr>
      <td className={TD}>
        <span dir="auto">{row.column}</span>
        <span dir="auto" className={NARROW}>
          {row.sample}
        </span>
      </td>
      <td dir="auto" className={`${TD} ${WIDE} text-ink-2`}>
        {row.sample}
      </td>
      <td className={TD}>
        <Select
          aria-label={row.label}
          value={row.value}
          onChange={(e) => row.pick(e.target.value)}
          className="max-w-full"
        >
          {targets.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
        <span className={cn(NARROW, 'mt-1', row.statusTone)}>{row.status}</span>
      </td>
      <td className={cn(TD, WIDE, 'text-xs text-ink-2', row.statusTone)}>{row.status}</td>
    </tr>
  );
}
