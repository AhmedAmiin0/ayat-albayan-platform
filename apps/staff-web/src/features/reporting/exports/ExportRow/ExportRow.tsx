import { ExportButton } from '@/features/reporting/exports/ExportButton';
import type { ExportRowProps } from './ExportRow.types';

export function ExportRow({ detail, ...button }: ExportRowProps) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-rule py-2.5 last:border-b-0">
      <span className="min-w-28 font-semibold">{button.label}</span>
      {detail}
      <span className="ms-auto">
        <ExportButton {...button} />
      </span>
    </li>
  );
}
