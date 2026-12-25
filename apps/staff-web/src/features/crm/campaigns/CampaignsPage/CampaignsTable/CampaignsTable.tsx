import { t } from '@ab/web-kit';
import { TableBox } from '@/components/data-table/TableBox';
import type { CampaignsTableProps } from './CampaignsTable.types';
import { CampaignRow } from './CampaignRow';

/** The list's one table; on a phone it scrolls sideways inside its box, never the page. */
export function CampaignsTable({ rows, onOpen }: CampaignsTableProps) {
  const C = t.crm.campaigns.columns;
  const TH = 'px-3 py-2.5 text-start text-xs font-semibold text-ink-2';
  const heads = [C.name, C.state, C.reach, C.results, C.created];
  return (
    <TableBox className="overflow-x-auto">
      <table className="w-full min-w-3xl border-collapse text-sm">
        <caption className="sr-only">{t.crm.campaigns.title}</caption>
        <thead className="bg-sunk">
          <tr>
            {heads.map((head) => (
              <th key={head} scope="col" className={TH}>
                {head}
              </th>
            ))}
            <th scope="col" className={TH}>
              <span className="sr-only">{t.common.actions}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <CampaignRow key={row.id} row={row} onOpen={onOpen} />
          ))}
        </tbody>
      </table>
    </TableBox>
  );
}
