import { useImperativeHandle, useRef } from 'react';
import { Platform, type TextInput, type TextStyle } from 'react-native';
import { shape, type, useTheme } from '../../../../../theme';
import type { GrowingFieldProps } from '../GrowingField.types';
import { GROWING_PAD } from '../growing-box';
import { GROWING_TEXT } from '../growing-lines';

/**
 * Android centres only a line that fits and lays an empty box's caret on Noto Sans Arabic's own
 * 34pt line, so there the line keeps the font's height and the padding takes the rest of 44pt.
 */
const NOTO_LINE = 34;
const LINE: Readonly<Record<'android' | 'other', (lineHeight: number) => TextStyle>> = {
  android: () => ({ paddingVertical: (shape.control.touch - NOTO_LINE) / 2 }),
  other: (lineHeight) => ({ paddingVertical: GROWING_PAD.y, lineHeight }),
};

const lineOf = (os: string) => LINE[os === 'android' ? 'android' : 'other'];

export function useRnGrowingInput(props: GrowingFieldProps) {
  const { color } = useTheme();
  const inner = useRef<TextInput>(null);
  useImperativeHandle(props.fieldRef, () => ({
    focus: () => inner.current?.focus(),
    blur: () => inner.current?.blur(),
  }));
  const font = GROWING_TEXT[props.size ?? 'base'];
  return {
    ref: inner,
    value: props.value,
    onChangeText: props.onChangeText,
    placeholder: props.placeholder ?? props.label,
    accessibilityLabel: props.label,
    maxLength: props.maxLength,
    autoFocus: props.autoFocus,
    testID: props.testID,
    onFocus: props.onFocus,
    onBlur: props.onBlur,
    onSelectionChange: (e: { nativeEvent: { selection: { start: number; end: number } } }) =>
      props.onSelectionChange?.(e.nativeEvent.selection),
    placeholderTextColor: color.ink3,
    style: {
      minHeight: shape.control.touch,
      maxHeight: props.maxHeight,
      paddingHorizontal: GROWING_PAD.x,
      textAlignVertical: 'center',
      includeFontPadding: false,
      color: color.ink,
      fontFamily: type.ui[400],
      fontSize: font.fontSize,
      ...lineOf(Platform.OS)(font.lineHeight),
    } satisfies TextStyle,
  };
}
