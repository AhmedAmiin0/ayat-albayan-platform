import { Card } from '@ab/web-kit';
import { PartRow } from './PartRow';
import type { PartRowsProps } from './PartRows.types';

export function PartRows({ label, parts, settings, switches }: PartRowsProps) {
  return (
    <Card asChild className="divide-y divide-rule">
      <ul aria-label={label}>
        {parts.map((row) => (
          <PartRow key={row.part} row={row} settings={settings} switches={switches} />
        ))}
      </ul>
    </Card>
  );
}
