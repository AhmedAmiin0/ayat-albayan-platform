import { t } from '@ab/web-kit';
import { SendFromCell } from '@/features/messaging/templates/lines/SendFromCell';
import {
  Label,
  NameCell,
  NumberCell,
  templateName,
} from '@/features/messaging/templates/template-cells';
import { categoryOptions, lineOptions } from '@/features/messaging/templates/template-filters';
import { col } from './col';
import type { TemplateColumnsInput } from './template-columns.types';

export function nameColumns({ phones, sendFrom }: TemplateColumnsInput) {
  return col.columns([
    // The value is the shown name, so it sorts and filters by what the row says.
    col.accessor((r) => templateName(r.key), {
      id: 'key',
      header: () => t.templates.name,
      cell: (c) => <NameCell name={c.getValue()} tpl={c.row.original} />,
      meta: { className: 'max-sm:order-1 max-sm:flex-[1_1_100%]', filter: { kind: 'text' } },
    }),
    // Still filtered by line.
    col.accessor('line', {
      header: () => t.templates.number,
      cell: (c) => <NumberCell line={c.getValue()} phone={phones[c.getValue()]} />,
      meta: { className: 'max-sm:order-3', filter: { kind: 'select', options: lineOptions() } },
    }),
    col.display({
      id: 'send_from',
      header: () => t.templates.sendFrom.header,
      cell: (c) => <SendFromCell tpl={c.row.original} {...sendFrom} />,
      meta: { className: 'max-sm:order-3 max-sm:flex-[1_1_100%]' },
    }),
    col.accessor('category', {
      header: () => t.templates.category,
      cell: (c) => (
        <span className="text-ink-2">
          <Label text={t.templates.category} />
          {t.enums.templateCategory[c.getValue()]}
        </span>
      ),
      meta: { className: 'max-sm:order-3', filter: { kind: 'select', options: categoryOptions() } },
    }),
  ]);
}
