import type { TextInputRef } from '@expo/ui';
import { useImperativeHandle, useRef } from 'react';
import { shape, type, useTheme } from '../../../../../theme';
import { useNativeText } from '../../../use-native-text';
import type { GrowingFieldProps } from '../GrowingField.types';
import { GROWING_PAD } from '../growing-box';
import { GROWING_TEXT, growingLines } from '../growing-lines';
import { nativeGrowingModifiers } from './native-growing-modifiers';

export function useNativeGrowingInput(props: GrowingFieldProps) {
  const { color } = useTheme();
  const { text, onChange } = useNativeText(props);
  const inner = useRef<TextInputRef>(null);
  useImperativeHandle(props.fieldRef, () => ({
    focus: () => inner.current?.focus(),
    blur: () => inner.current?.blur(),
  }));
  const font = GROWING_TEXT[props.size ?? 'base'];
  const pad = 2 * GROWING_PAD.y;
  const lines = growingLines({ maxHeight: props.maxHeight, lineHeight: font.lineHeight, pad });
  return {
    ref: inner,
    value: text,
    onChangeText: onChange,
    multiline: true,
    placeholder: props.placeholder ?? props.label,
    placeholderTextColor: color.ink3,
    maxLength: props.maxLength,
    autoFocus: props.autoFocus,
    testID: props.testID,
    onSelectionChange: props.onSelectionChange,
    onFocus: props.onFocus,
    onBlur: props.onBlur,
    style: { paddingHorizontal: GROWING_PAD.x, paddingVertical: GROWING_PAD.y },
    textStyle: { fontFamily: type.ui[400], fontSize: font.fontSize, color: color.ink },
    modifiers: nativeGrowingModifiers({
      label: props.label,
      lines,
      minHeight: shape.control.touch - pad,
    }),
  };
}
