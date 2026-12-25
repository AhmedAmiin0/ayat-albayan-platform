import { Link } from '@tanstack/react-router';
import { Button, t } from '@ab/web-kit';
import type { PersonRowProps } from './PersonRow.types';

/** One person of the report and the way to their contact and chat. */
export function PersonRow(p: PersonRowProps) {
  const TD = 'border-b border-rule px-3 py-2';
  return (
    <tr>
      <th scope="row" className={`${TD} text-start font-normal`}>
        {p.name}
      </th>
      <td className={TD}>{p.outcome}</td>
      <td className={`${TD} text-ink-2`}>{p.reason}</td>
      <td className={`${TD} text-ink-2`}>{p.sent}</td>
      <td className={TD}>
        <Button asChild variant="ghost" size="sm">
          <Link to="/admin/contacts/$contactId" params={{ contactId: p.contactId }}>
            {t.crm.campaigns.actions.openChat}
          </Link>
        </Button>
      </td>
    </tr>
  );
}
