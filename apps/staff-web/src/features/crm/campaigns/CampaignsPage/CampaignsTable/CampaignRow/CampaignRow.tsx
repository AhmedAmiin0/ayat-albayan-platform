import { Button, RowMenu, StackedBar, StatusChip, t } from '@ab/web-kit';
import type { CampaignRowProps } from './CampaignRow.types';
import { useCampaignRow } from './use-campaign-row';

/** A campaign: its name opens it, its bar shows the results, its menu acts on it. */
export function CampaignRow(props: CampaignRowProps) {
  const v = useCampaignRow(props);
  return (
    <tr>
      <th
        scope="row"
        className="border-b border-rule px-3 py-2 text-start align-middle font-normal"
      >
        <Button variant="ghost" onClick={v.open}>
          {props.row.name}
        </Button>
      </th>
      <td className="border-b border-rule px-3 py-2 align-middle">
        <StatusChip tone={v.state.tone} glyph={v.state.glyph} label={v.state.label} size="sm" />
      </td>
      <td className="border-b border-rule px-3 py-2 align-middle tabular-nums">{v.reach}</td>
      <td className="min-w-48 border-b border-rule px-3 py-2 align-middle">
        <StackedBar label={t.crm.campaigns.report.title} segments={v.segments} empty="—" />
      </td>
      <td className="border-b border-rule px-3 py-2 align-middle text-ink-2">{v.created}</td>
      <td className="border-b border-rule px-3 py-2 align-middle">
        <RowMenu label={v.menuLabel} items={v.items} />
      </td>
    </tr>
  );
}
