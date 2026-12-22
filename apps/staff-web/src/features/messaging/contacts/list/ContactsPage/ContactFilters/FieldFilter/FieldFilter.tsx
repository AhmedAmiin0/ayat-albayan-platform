import { Field, Select, t } from '@ab/web-kit';
import { ActionDialog } from '@/features/messaging/contacts/ActionDialog';
import { FieldValueInput } from '@/features/messaging/contacts/contact/FieldValueInput';
import type { FieldFilterProps } from './FieldFilter.types';
import { useFieldFilter } from './use-field-filter';

/** The value input follows the picked field's kind, so it is checked like a stored value. */
export function FieldFilter(props: FieldFilterProps) {
  const v = useFieldFilter(props);
  return (
    <ActionDialog
      title={t.crm.contacts.web.list.filter.fieldPick}
      confirmLabel={t.crm.contacts.web.list.filter.fieldApply}
      onConfirm={v.apply}
      onClose={props.onClose}
      disabled={!v.ready}
    >
      <div className="grid gap-3">
        <Field label={t.crm.contacts.web.list.filter.fieldPick}>
          {(p) => (
            <Select
              {...p}
              value={v.fieldId}
              onChange={(e) => v.pickField(e.target.value)}
              className="max-w-full"
            >
              <option value="">{t.crm.contacts.web.list.filter.fieldNone}</option>
              {props.fields.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {v.field && (
          <FieldValueInput
            field={v.field}
            value={v.value}
            onChange={v.setValue}
            label={t.crm.contacts.web.list.filter.fieldValue}
          />
        )}
      </div>
    </ActionDialog>
  );
}
