import { View } from 'react-native';
import { space, type, useTheme } from '../../../../../theme';
import { ErrorLine } from '../../../../feedback/ErrorLine';
import { AppText } from '../../../../primitives/AppText';
import { Field } from '../../../Field';
import type { HintedFieldProps } from './HintedField.types';

/** ui/Field plus its hint and its field-level error (docs/07 §10: 13pt+ cinnabar under it). */
export function HintedField({ error, hint, ...field }: HintedFieldProps) {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[1] }}>
      <Field {...field} accessibilityHint={error ?? hint} />
      {hint ? (
        <AppText
          style={{
            fontFamily: type.ui[400],
            fontSize: type.size.xs,
            lineHeight: type.lineHeight(type.size.xs),
            color: color.ink3,
          }}
        >
          {hint}
        </AppText>
      ) : null}
      {error ? <ErrorLine message={error} /> : null}
    </View>
  );
}
