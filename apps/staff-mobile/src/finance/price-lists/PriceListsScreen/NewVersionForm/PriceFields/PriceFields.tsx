import { View } from 'react-native';
import { ErrorLine, Field, Section, space } from '@ab/mobile-kit';
import { cellStyle, fieldGroups } from './price-fields.helpers';
import type { PriceFieldsProps } from './PriceFields.types';

/** Whole SAR prices, one row of lesson lengths per package. */
export function PriceFields(props: PriceFieldsProps) {
  const groups = fieldGroups(props);
  return (
    <View style={{ gap: space[4] }}>
      {groups.map((g) => (
        <Section key={g.key} title={g.title}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
            {g.fields.map((f) => (
              <View
                key={f.key}
                testID={`cell-${f.key}`}
                style={cellStyle(g.fields.length)}
              >
                <Field
                  testID={`price-${f.key}`}
                  label={f.label}
                  accessibilityHint={f.hint}
                  value={f.value}
                  onChangeText={(text) => props.onChange(f.key, text)}
                  keyboardType="number-pad"
                  inputMode="numeric"
                />
              </View>
            ))}
          </View>
          {g.fields.map((f) =>
            f.error === null ? null : <ErrorLine key={f.key} message={f.error} />,
          )}
        </Section>
      ))}
    </View>
  );
}
