import { Link } from '@tanstack/react-router';
import { t, cn } from '@ab/web-kit';
import { communicationsSearch } from '@/features/platform/settings/pages/page-search';
import type { AudienceCount } from '@/features/platform/settings/pages/communications/overview/overview-counts';
import {
  CELL,
  LINK,
  TH,
} from '@/features/platform/settings/pages/communications/overview/overview-table';

export function AudienceTable({ rows }: { rows: AudienceCount[] }) {
  const h = t.communicationsHub;
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <caption className="mb-1 text-start text-xs text-ink-3">{h.whatCaption}</caption>
        <thead>
          <tr>
            <th scope="col" className={TH}>
              {h.colAudience}
            </th>
            <th scope="col" className={cn(TH, 'w-24')}>
              {h.colOn}
            </th>
            <th scope="col" className={cn(TH, 'w-24')}>
              {h.colOff}
            </th>
            <th scope="col" className={cn(TH, 'w-16')}>
              <span className="sr-only">{h.colOpen}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.audience} data-audience={row.audience}>
              <th scope="row" className={cn(CELL, 'font-semibold')}>
                {row.label}
              </th>
              <td className={cn(CELL, 'tabular-nums', row.on > 0 && 'font-semibold text-ok')}>
                {row.on}
              </td>
              <td className={cn(CELL, 'tabular-nums text-ink-2')}>{row.off}</td>
              <td className={CELL}>
                <Link
                  to="/admin/settings/communications"
                  search={communicationsSearch('catalogue', row.audience)}
                  aria-label={h.openAudience.replace('{audience}', row.label)}
                  className={LINK}
                >
                  {h.colOpen}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
