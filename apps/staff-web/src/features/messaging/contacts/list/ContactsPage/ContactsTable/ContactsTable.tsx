import { Checkbox, t } from '@ab/web-kit';
import { TableBox } from '@/components/data-table/TableBox';
import type { ContactsTableProps } from './ContactsTable.types';
import { ContactRow } from './ContactRow';

/**
 * The board's one table: the page scrolls, the box only on a tall window (TableBox); on a phone
 * the wide table scrolls sideways inside its box, never the page.
 */
export function ContactsTable(props: ContactsTableProps) {
  const C = t.crm.contacts.web.list.columns;
  const TH = 'px-3 py-2.5 text-start text-xs font-semibold text-ink-2';
  const heads = [C.name, C.channels, C.type, C.stage, C.tags, C.owner, C.last];
  return (
    <TableBox className="overflow-x-auto">
      <table className="w-full min-w-3xl border-collapse text-sm">
        <caption className="sr-only">{t.crm.contacts.common.title}</caption>
        <thead className="bg-sunk">
          <tr>
            <th scope="col" className={`${TH} w-10`}>
              <Checkbox
                label={C.select}
                labelHidden
                checked={props.allPicked}
                onCheckedChange={props.onToggleAll}
              />
            </th>
            {heads.map((head) => (
              <th key={head} scope="col" className={TH}>
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {props.rows.length === 0 && (
            <tr>
              <td colSpan={8} className="px-3 py-8 text-center text-ink-3">
                {t.crm.contacts.web.list.empty}
              </td>
            </tr>
          )}
          {props.rows.map((view) => (
            <ContactRow key={view.id} view={view} onToggle={props.onToggle} />
          ))}
        </tbody>
      </table>
    </TableBox>
  );
}
