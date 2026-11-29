import { Button, Field, Input, Select, t } from '@ab/web-kit';
import { paidAtDay } from '@/features/finance/payments';
import type { BroughtByEditorProps } from './BroughtByEditor.types';

/** The admin's pick of the assistant and the day the student was brought. */
export function BroughtByEditor(props: BroughtByEditorProps) {
  const B = t.assistants.brought;
  const { value, setPick, options, day, setDay, changed, pending, submit, saved } = props;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <Field label={B.select}>
        {(p) => (
          <Select
            {...p}
            className="w-auto min-w-48"
            value={value}
            onChange={(e) => setPick(e.target.value)}
          >
            <option value="">{B.noneOption}</option>
            {options.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {value !== '' && (
        <Field label={B.broughtAt}>
          {(p) => (
            <Input
              {...p}
              type="date"
              dir="ltr"
              max={paidAtDay()}
              value={day}
              onChange={(e) => setDay(e.target.value)}
            />
          )}
        </Field>
      )}
      <Button type="button" variant="secondary" disabled={!changed || pending} onClick={submit}>
        {B.save}
      </Button>
      {saved && (
        <span role="status" className="pb-2.5 text-sm text-ok">
          {B.saved}
        </span>
      )}
    </div>
  );
}
