import { Field, FilterPills } from '@ab/mobile-kit';
import { DatePickerField } from '@/core/ui/form/date-picker';
import type { FieldValueInputProps } from './FieldValueInput.types';
import { useFieldValueInput } from './use-field-value-input';

/** One custom field's value, entered by its kind (the API checks it again). */
export function FieldValueInput(props: FieldValueInputProps) {
  const input = useFieldValueInput(props);
  if (input.mode === 'date') {
    return (
      <DatePickerField
        label={props.field.name}
        day={props.value}
        range={input.range}
        opensOn={input.opensOn}
        onChange={props.onChange}
        note={null}
        testID="field-value-date"
      />
    );
  }
  if (input.mode === 'pills') {
    return (
      <FilterPills
        items={input.pills}
        value={props.value}
        onChange={props.onChange}
        accessibilityLabel={props.field.name}
        role="radiogroup"
        wrap
      />
    );
  }
  return (
    <Field
      label={props.field.name}
      value={props.value}
      onChangeText={props.onChange}
      keyboardType={input.keyboard}
      testID="field-value-text"
    />
  );
}
