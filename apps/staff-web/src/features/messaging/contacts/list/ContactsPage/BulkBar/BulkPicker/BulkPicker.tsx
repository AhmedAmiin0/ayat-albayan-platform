import { Button, t } from '@ab/web-kit';
import { OptionSelect } from '@/features/messaging/contacts/OptionSelect';
import type { BulkPickerProps } from './BulkPicker.types';

export function BulkPicker(props: BulkPickerProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <OptionSelect
        label={props.label}
        placeholder={props.label}
        options={props.options}
        value={props.value}
        onChange={props.onChange}
      />
      <Button size="sm" disabled={props.disabled} onClick={props.onApply}>
        {t.crm.contacts.web.bulk.apply}
      </Button>
    </div>
  );
}
