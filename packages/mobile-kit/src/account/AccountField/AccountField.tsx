import type { FieldProps } from '../../ui/form/Field';
import { HintedField, type HintedFieldProps } from '../../ui/form/route/TextField/HintedField';

/** ui/Field plus its hint and its field-level error, as the kit text field shows them. */
export function AccountField(props: HintedFieldProps) {
  return <HintedField {...props} />;
}

/** The current-password input every sensitive change asks for (R-ACC-02..04). */
export function passwordInput(label: string): Partial<FieldProps> & { label: string } {
  return {
    label,
    secureTextEntry: true,
    autoCapitalize: 'none',
    autoCorrect: false,
    autoComplete: 'current-password',
    textContentType: 'password',
    ltr: true,
  };
}
