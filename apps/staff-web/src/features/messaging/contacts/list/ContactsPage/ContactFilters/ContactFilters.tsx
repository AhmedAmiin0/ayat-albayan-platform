import { Button, Select, t } from '@ab/web-kit';
import { ColumnFilterText } from '@/components/data-table/ColumnFilterText';
import type { ContactFiltersProps } from './ContactFilters.types';
import { FieldFilter } from './FieldFilter';
import { useContactFilters } from './use-contact-filters';

export function ContactFilters(props: ContactFiltersProps) {
  const v = useContactFilters(props);
  return (
    <div
      role="group"
      aria-label={t.crm.contacts.web.list.filtersLabel}
      className="mb-3 flex flex-wrap items-center gap-2"
    >
      <div className="w-full sm:w-64">
        <ColumnFilterText
          ariaLabel={t.crm.contacts.web.list.search}
          placeholder={t.crm.contacts.web.list.search}
          value={v.q}
          onChange={v.search}
        />
      </div>
      {v.menus.map((menu) => (
        <Select
          key={menu.key}
          aria-label={menu.label}
          value={menu.value}
          onChange={(e) => v.pick(menu.key, e.target.value)}
          className="w-auto max-w-full"
        >
          <option value="">{v.allLabel(menu)}</option>
          {menu.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      ))}
      {v.chip === null ? (
        <Button variant="ghost" size="sm" onClick={v.openField}>
          {t.crm.contacts.web.list.filter.field}
        </Button>
      ) : (
        <span className="flex items-center gap-1 rounded-full bg-sunk ps-3 text-sm">
          {v.chip}
          <Button variant="ghost" size="sm" onClick={v.clearField}>
            {t.crm.contacts.web.list.filter.fieldClear}
          </Button>
        </span>
      )}
      {v.picking && <FieldFilter fields={v.fields} onApply={v.applyField} onClose={v.closeField} />}
    </div>
  );
}
