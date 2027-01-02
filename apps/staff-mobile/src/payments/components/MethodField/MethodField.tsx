import { ErrorLine, FilterPills, FormLabel, t } from '@ab/mobile-kit';
import { View } from 'react-native';
import { methodPills, pickedMethod } from './method-field.helpers';
import type { MethodFieldProps } from './MethodField.types';

/** How the money was paid, under its label: the students' and the teachers' payment forms. */
export function MethodField({ value, onChange, error }: MethodFieldProps) {
  return (
    <View style={{ gap: 6 }}>
      <FormLabel>{t.payments.method}</FormLabel>
      <FilterPills
        role="radiogroup"
        accessibilityLabel={t.payments.method}
        items={methodPills()}
        value={value ?? ''}
        onChange={pickedMethod(onChange)}
      />
      {error ? <ErrorLine message={error} /> : null}
    </View>
  );
}
