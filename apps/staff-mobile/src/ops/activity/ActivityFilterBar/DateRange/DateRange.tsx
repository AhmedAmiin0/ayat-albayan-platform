import { View } from 'react-native';
import { t, Field } from '@ab/mobile-kit';
import type { DateRangeProps } from './DateRange.types';

/** The from and to days, side by side, typed as the API reads them. */
export function DateRange({ from, to, onChange }: DateRangeProps) {
  const a = t.mobileAdmin.activity;
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Field
          label={a.from}
          value={from}
          placeholder={a.datePlaceholder}
          onChangeText={(next) => onChange({ from: next })}
          keyboardType="numbers-and-punctuation"
          ltr
        />
      </View>
      <View style={{ flex: 1 }}>
        <Field
          label={a.to}
          value={to}
          placeholder={a.datePlaceholder}
          onChangeText={(next) => onChange({ to: next })}
          keyboardType="numbers-and-punctuation"
          ltr
        />
      </View>
    </View>
  );
}
