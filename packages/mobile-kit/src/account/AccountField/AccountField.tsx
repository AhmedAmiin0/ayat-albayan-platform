import { HintedField, type HintedFieldProps } from '../../ui/form/route/TextField/HintedField';

/** ui/Field plus its hint and its field-level error, as the kit text field shows them. */
export function AccountField(props: HintedFieldProps) {
  return <HintedField {...props} />;
}
