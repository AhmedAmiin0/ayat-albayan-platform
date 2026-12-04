import { View } from 'react-native';
import { t, ErrorLine, FilterPills, FormLabel } from '@ab/mobile-kit';
import { methodPills } from '@/payments/components/PaymentForm/payment-form-labels';
import type { MethodFieldProps } from './MethodField.types';

export function MethodField({ value, error, onPick }: MethodFieldProps) {
  return (
    <View style={{ gap: 6 }}>
      <FormLabel>{t.payments.method}</FormLabel>
      <FilterPills
        role="radiogroup"
        accessibilityLabel={t.payments.method}
        items={methodPills()}
        value={value ?? ''}
        onChange={onPick}
      />
      {error ? <ErrorLine message={error} /> : null}
    </View>
  );
}
