import { Button, t } from '@ab/web-kit';
import { FieldValueInput } from '@/features/messaging/contacts/contact/FieldValueInput';
import type { FieldRowProps } from './FieldRow.types';
import { useFieldRow } from './use-field-row';

/** Without contacts.edit the value is plain text; with it, its kind's control and a save. */
export function FieldRow(props: FieldRowProps) {
  const v = useFieldRow(props);
  return (
    <div className="grid gap-1">
      <dt className="text-xs text-ink-2">{props.field.name}</dt>
      <dd className="flex flex-wrap items-center gap-2 text-sm">
        {props.editable ? (
          <>
            <FieldValueInput
              field={props.field}
              value={v.typed}
              onChange={v.setDraft}
              label={v.label}
            />
            {v.changed && (
              <Button variant="secondary" size="sm" disabled={v.busy} onClick={v.save}>
                {t.common.save}
              </Button>
            )}
          </>
        ) : (
          <span dir="auto">{v.shown}</span>
        )}
      </dd>
      {v.error && (
        <p role="alert" className="text-xs text-danger">
          {v.error}
        </p>
      )}
    </div>
  );
}
