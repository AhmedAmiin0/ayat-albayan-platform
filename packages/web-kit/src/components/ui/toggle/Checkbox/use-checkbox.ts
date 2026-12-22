import { useId } from 'react';
import type { CheckboxProps, CheckboxView } from './Checkbox.types';

export function useCheckbox(props: CheckboxProps): CheckboxView {
  const labelClassName = props.labelHidden === true ? 'sr-only' : undefined;
  return { ...props, hintId: useId(), labelClassName };
}
