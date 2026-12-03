import { t } from '@ab/web-kit';
import { Label, StatusCell } from '@/features/messaging/templates/template-cells';
import { qualityOptions, statusOptions } from '@/features/messaging/templates/template-filters';
import { CheckedAt } from './CheckedAt';
import { col } from './col';
import type { TemplateColumnsInput } from './template-columns.types';

const QUALITY: Record<string, string | undefined> = t.templates.qualityScore;

export function stateColumns({ factsOf }: TemplateColumnsInput) {
  return col.columns([
    col.accessor('status', {
      header: () => t.templates.status,
      cell: (c) => (
        <StatusCell tpl={c.row.original} crm={factsOf(c.row.original.line)?.provider === 'crm'} />
      ),
      meta: { className: 'max-sm:order-2', filter: { kind: 'select', options: statusOptions() } },
    }),
    col.accessor('quality', {
      header: () => t.templates.quality,
      // Meta's quality only means something for an approved template; a rejected one shows «—».
      cell: (c) => (
        <span className="text-ink-2">
          <Label text={t.templates.quality} />
          {c.row.original.status === 'approved'
            ? (QUALITY[c.getValue() ?? 'UNKNOWN'] ?? c.getValue())
            : '—'}
        </span>
      ),
      meta: { className: 'max-sm:order-4', filter: { kind: 'select', options: qualityOptions() } },
    }),
    col.accessor('last_checked_at', {
      header: () => t.templates.lastChecked,
      cell: (c) => {
        const at = c.getValue();
        return (
          <span>
            <Label text={t.templates.lastChecked} />
            {at ? (
              <CheckedAt at={at} />
            ) : (
              <span className="text-ink-3">{t.templates.neverChecked}</span>
            )}
          </span>
        );
      },
      meta: { className: 'max-sm:order-5' },
    }),
  ]);
}
