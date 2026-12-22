import { t } from '@ab/web-kit';
import type { ContactFieldsProps } from './ContactFields.types';
import { FieldRow } from './FieldRow';
import { useContactFields } from './use-contact-fields';

/** One contact's custom fields; editable per kind with contacts.edit, read only without. */
export function ContactFields(props: ContactFieldsProps) {
  const v = useContactFields(props);
  return (
    <section aria-label={t.crm.contacts.web.contact.fields} className="grid gap-2">
      <h3 className="text-xs font-semibold text-ink-2">{t.crm.contacts.web.contact.fields}</h3>
      {v.rows.length === 0 && (
        <p className="text-xs text-ink-3">{t.crm.contacts.web.contact.noFields}</p>
      )}
      <dl className="grid gap-2">
        {v.rows.map((row) => (
          <FieldRow
            key={row.field.id}
            contactId={props.contact.id}
            field={row.field}
            value={row.value}
            editable={props.editable}
          />
        ))}
      </dl>
    </section>
  );
}
