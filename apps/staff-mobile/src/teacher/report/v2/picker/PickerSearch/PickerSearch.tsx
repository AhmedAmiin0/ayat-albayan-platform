import { TextInput } from 'react-native';
import { t, shape, type, useTheme } from '@ab/mobile-kit';
import type { PickerSearchProps } from './PickerSearch.types';

export function PickerSearch({ value, onChange }: PickerSearchProps) {
  const { color } = useTheme();
  const picker = t.reports.v2.picker;
  return (
    <TextInput
      accessibilityLabel={picker.search}
      placeholder={picker.searchPlaceholder}
      placeholderTextColor={color.ink3}
      value={value}
      onChangeText={onChange}
      style={{
        minHeight: shape.control.comfort,
        paddingHorizontal: 14,
        borderWidth: 1,
        borderColor: color.ruleInput,
        borderRadius: 10,
        backgroundColor: color.sunk,
        color: color.ink,
        fontFamily: type.ui[400],
        fontSize: type.size.body,
      }}
    />
  );
}
