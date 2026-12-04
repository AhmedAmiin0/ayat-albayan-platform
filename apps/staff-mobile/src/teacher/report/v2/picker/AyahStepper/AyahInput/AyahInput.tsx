import { TextInput } from 'react-native';
import { type, useTheme } from '@ab/mobile-kit';
import type { AyahInputProps } from './AyahInput.types';

/** Typed digits apply when editing ends, so "25" never passes through "2". */
export function AyahInput({ label, text, disabled, onChangeText, onEndEditing }: AyahInputProps) {
  const { color } = useTheme();
  return (
    <TextInput
      accessibilityLabel={label}
      keyboardType="number-pad"
      editable={!disabled}
      value={text}
      onChangeText={onChangeText}
      onEndEditing={onEndEditing}
      selectTextOnFocus
      style={{
        minWidth: 48,
        textAlign: 'center',
        fontFamily: type.ui[700],
        fontSize: type.size.lg,
        color: color.ink,
        fontVariant: ['tabular-nums'],
      }}
    />
  );
}
